import { useEffect, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';

export function SplashScreen() {
  const [visible, setVisible] = useState(true);
  const reducedMotion = useReducedMotion();

  useEffect(() => {
    const duration = reducedMotion ? 650 : 1850;
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, duration);
    return () => window.clearTimeout(timer);
  }, [reducedMotion]);

  return (
    <AnimatePresence>
      {visible ? (
        <motion.div
          key="luqmax-splash"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.02 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          onClick={() => setVisible(false)}
          role="presentation"
          className="fixed inset-0 z-[60] flex flex-col items-center justify-center safe-area-modal select-none cursor-pointer"
          style={{
            background:
              'radial-gradient(900px 500px at 100% 0%, #0b3a73 0%, transparent 65%), radial-gradient(700px 600px at 0% 100%, #07264d 0%, transparent 60%), #030811',
          }}
        >
          <div className="relative flex flex-col items-center text-center px-6">
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 0.55, scale: 1 }}
              transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
              className="pointer-events-none absolute -inset-x-12 -inset-y-8 rounded-full bg-[#2e7bff]/20 blur-3xl"
            />

            <motion.h1
              initial={{ opacity: 0, y: 16, letterSpacing: '0.22em' }}
              animate={{ opacity: 1, y: 0, letterSpacing: '0.08em' }}
              transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
              className="relative text-4xl sm:text-5xl font-extrabold uppercase text-white tracking-wider"
            >
              Luqmax
            </motion.h1>

            <motion.div
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ duration: 0.55, delay: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-3.5 h-px w-20 bg-gradient-to-r from-transparent via-[#67b4ff]/70 to-transparent"
            />

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.36, ease: [0.22, 1, 0.36, 1] }}
              className="relative mt-3 text-xs sm:text-sm font-semibold tracking-[0.18em] text-[#96d2ff]"
            >
              cleaner / fresher / better drive
            </motion.p>
          </div>
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}
