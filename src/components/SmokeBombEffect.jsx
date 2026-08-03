import React, { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useGameStore } from '../store/useGameStore';

export const SmokeBombEffect = () => {
  const isSmokeScreened = useGameStore((state) => state.isSmokeScreened);
  const smokeScreenDuration = useGameStore((state) => state.smokeScreenDuration);
  const clearSmokeScreen = useGameStore((state) => state.clearSmokeScreen);

  useEffect(() => {
    if (isSmokeScreened) {
      const timer = setTimeout(() => {
        clearSmokeScreen();
      }, smokeScreenDuration * 1000);

      return () => clearTimeout(timer);
    }
  }, [isSmokeScreened, smokeScreenDuration, clearSmokeScreen]);

  return (
    <AnimatePresence>
      {isSmokeScreened && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.3 }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-auto bg-slate-950/95 select-none overflow-hidden"
        >
          {/* Subtle animated smoke effect */}
          <div className="absolute inset-0 bg-gradient-to-b from-slate-900 via-slate-950 to-black opacity-90" />

          {/* Central message overlay */}
          <div className="relative text-center z-10 p-6 max-w-sm">
            <motion.div
              animate={{ y: [0, -6, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="text-6xl mb-4"
            >
              🌫️
            </motion.div>
            
            <h2 className="text-2xl font-black text-rose-500 uppercase tracking-widest mb-2">
              SİS BOMBASI YEDİN!
            </h2>
            
            <p className="text-sm text-slate-300 font-medium leading-relaxed">
              Görüşün kısıtlandı. 5 saniye boyunca soruya cevap veremezsin!
            </p>
            
            <div className="mt-6 flex justify-center gap-1.5">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 1.25, 1], opacity: [0.3, 1, 0.3] }}
                  transition={{ repeat: Infinity, duration: 1.2, delay: i * 0.15 }}
                  className="w-2.5 h-2.5 rounded-full bg-rose-500"
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
