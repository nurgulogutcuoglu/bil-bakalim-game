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
          initial={{ opacity: 0, scale: 0.8 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 1.1 }}
          transition={{ duration: 0.6, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center pointer-events-auto bg-black/95 select-none overflow-hidden"
        >
          {/* Animated smoke rings/clouds using absolute nested divs */}
          <motion.div
            animate={{ 
              scale: [1, 1.2, 1],
              rotate: [0, 45, 0],
              opacity: [0.3, 0.5, 0.3] 
            }}
            transition={{ repeat: Infinity, duration: 8, ease: "easeInOut" }}
            className="absolute w-[150vw] h-[150vh] bg-[radial-gradient(circle,rgba(20,20,25,0.95)_0%,rgba(0,0,0,1)_80%)] filter blur-3xl opacity-60"
          />

          <motion.div
            animate={{ 
              scale: [1.2, 1, 1.2],
              rotate: [180, 225, 180],
              opacity: [0.2, 0.4, 0.2] 
            }}
            transition={{ repeat: Infinity, duration: 6, ease: "easeInOut" }}
            className="absolute w-[120vw] h-[120vh] bg-[radial-gradient(circle,rgba(35,35,45,0.95)_0%,rgba(10,10,12,0.98)_70%)] filter blur-2xl opacity-50"
          />

          {/* Central message overlay */}
          <div className="relative text-center z-10 p-6 max-w-sm">
            {/* Warning indicator */}
            <motion.div
              animate={{ 
                y: [0, -10, 0],
                filter: ["drop-shadow(0 0 10px rgba(239, 68, 68, 0.5))", "drop-shadow(0 0 20px rgba(239, 68, 68, 0.8))", "drop-shadow(0 0 10px rgba(239, 68, 68, 0.5))"]
              }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
              className="text-6xl mb-4"
            >
              🌫️
            </motion.div>
            
            <h2 className="text-2xl font-black text-rose-500 uppercase tracking-widest mb-2">
              SİS BOMBASI YEDİN!
            </h2>
            
            <p className="text-sm text-slate-300 font-medium">
              Görüşün kısıtlandı. 5 saniye boyunca soruya cevap veremez veya klavye kullanamazsın!
            </p>
            
            {/* Action blocker style placeholder overlay details */}
            <div className="mt-6 flex justify-center gap-1">
              {[...Array(5)].map((_, i) => (
                <motion.div
                  key={i}
                  animate={{ scale: [1, 1.3, 1], opacity: [0.4, 1, 0.4] }}
                  transition={{ repeat: Infinity, duration: 1.5, delay: i * 0.2 }}
                  className="w-2 h-2 rounded-full bg-rose-600"
                />
              ))}
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
