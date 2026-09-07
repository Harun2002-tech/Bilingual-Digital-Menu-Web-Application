import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLanguage } from '@/contexts/LanguageContext';

interface BannerSlide {
  image: string;
  badge: string;
  title_en: string;
  title_am: string;
  subtitle_en: string;
  subtitle_am: string;
}

const SLIDES: BannerSlide[] = [
  {
    image: 'https://images.pexels.com/photos/7702442/pexels-photo-7702442.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    badge: 'OURS SPECIAL',
    title_en: 'Fresh Coffee & Breakfast',
    title_am: 'ትኩስ ቡና & ቁርስ ምግቦች',
    subtitle_en: 'Best picks this morning',
    subtitle_am: 'ዛሬ ጧት ምርጥ ምርጫ',
  },
  {
    image: 'https://images.pexels.com/photos/6742970/pexels-photo-6742970.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    badge: 'OURS SPECIAL',
    title_en: 'Traditional Ethiopian Ceremony',
    title_am: 'ባህላዊ የኢትዮጵያ ቡና ሥነ ሥርዓት',
    subtitle_en: 'Authentic taste of home',
    subtitle_am: 'እናቴ ጣዕም የቤት',
  },
  {
    image: 'https://images.pexels.com/photos/35160887/pexels-photo-35160887.jpeg?auto=compress&cs=tinysrgb&h=650&w=940',
    badge: 'OURS SPECIAL',
    title_en: 'Cozy Morning Treats',
    title_am: 'ምሩሕ የጧት እንከቶች',
    subtitle_en: 'Pastries, coffee & tea',
    subtitle_am: 'ጥብስ፣ ቡና & ሻይ',
  },
];

const AUTO_PLAY_INTERVAL = 4000;

export default function BannerCarousel() {
  const { lang } = useLanguage();
  const [current, setCurrent] = useState(0);
  const [direction, setDirection] = useState(1);

  const paginate = useCallback((dir: number) => {
    setDirection(dir);
    setCurrent((prev) => (prev + dir + SLIDES.length) % SLIDES.length);
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      setDirection(1);
      setCurrent((prev) => (prev + 1) % SLIDES.length);
    }, AUTO_PLAY_INTERVAL);
    return () => clearInterval(timer);
  }, []);

  const slide = SLIDES[current];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-4">
      <div className="relative h-40 sm:h-52 rounded-2xl overflow-hidden shadow-lg">
        <AnimatePresence mode="popLayout" custom={direction}>
          <motion.div
            key={current}
            custom={direction}
            initial={{ opacity: 0, x: direction * 100 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: direction * -100 }}
            transition={{ duration: 0.4, ease: 'easeInOut' }}
            className="absolute inset-0"
          >
            <img
              src={slide.image}
              alt={lang === 'en' ? slide.title_en : slide.title_am}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black/70 via-black/40 to-transparent" />

            {/* Content */}
            <div className="absolute inset-0 flex flex-col justify-center px-5 sm:px-8 max-w-[70%]">
              <motion.span
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="inline-block w-fit px-2.5 py-1 rounded-full bg-primary-500 text-white text-[11px] font-bold tracking-wide mb-2"
              >
                {slide.badge}
              </motion.span>
              <motion.h2
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="font-display text-lg sm:text-2xl font-bold text-white drop-shadow-lg leading-tight"
              >
                {lang === 'en' ? slide.title_en : slide.title_am}
              </motion.h2>
              <motion.p
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="text-sm text-white/85 drop-shadow mt-1"
              >
                {lang === 'en' ? slide.subtitle_en : slide.subtitle_am}
              </motion.p>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Pagination dots */}
        <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
          {SLIDES.map((_, i) => (
            <button
              key={i}
              onClick={() => {
                setDirection(i > current ? 1 : -1);
                setCurrent(i);
              }}
              className={`h-1.5 rounded-full transition-all duration-300 ${
                i === current ? 'w-6 bg-white' : 'w-1.5 bg-white/50'
              }`}
            />
          ))}
        </div>

        {/* Arrow controls */}
        <button
          onClick={() => paginate(-1)}
          className="hidden sm:flex absolute left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm items-center justify-center transition-colors"
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path d="M15 18l-6-6 6-6" />
          </svg>
        </button>
        <button
          onClick={() => paginate(1)}
          className="hidden sm:flex absolute right-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white/20 hover:bg-white/30 backdrop-blur-sm items-center justify-center transition-colors"
        >
          <svg className="w-4 h-4 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path d="M9 18l6-6-6-6" />
          </svg>
        </button>
      </div>
    </div>
  );
}
