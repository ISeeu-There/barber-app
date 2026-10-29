import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { useApp } from '../../context/AppContext.tsx';
import { AnimatedBarberPole } from '../common/AnimatedBarberPole.tsx';
import { Battery, Wifi, Sparkles, Scissors, RotateCcw } from 'lucide-react';

export const SplashScreen: React.FC = () => {
  const { setScreen } = useApp();

  // Loading animation phases: 'loading' -> 'ready'
  const [loadingPhase, setLoadingPhase] = useState<'loading' | 'ready'>('loading');
  const [progress, setProgress] = useState(0);
  const [loadingText, setLoadingText] = useState('Opening Barberly studio...');

  useEffect(() => {
    // If already visited or testing, runs smooth initial loading sequence
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(interval);
          setLoadingPhase('ready');
          return 100;
        }
        const next = prev + 12;
        if (next > 70) {
          setLoadingText('Syncing live barber chairs...');
        } else if (next > 35) {
          setLoadingText('Polishing scissors & straight razors...');
        }
        return next;
      });
    }, 150);

    return () => clearInterval(interval);
  }, [loadingPhase]);

  const handleSkipOrReplay = () => {
    if (loadingPhase === 'loading') {
      setProgress(100);
      setLoadingPhase('ready');
    } else {
      setProgress(0);
      setLoadingText('Opening Barberly studio...');
      setLoadingPhase('loading');
    }
  };

  return (
    <div className="relative min-h-[780px] h-full flex flex-col justify-between overflow-hidden bg-slate-950 text-white select-none">
      {/* Cinematic Barbershop Atmospheric Background (Clean, No Duplicate Ghost Text) */}
      <div className="absolute inset-0 z-0 pointer-events-none overflow-hidden">
        {/* Overhead Warm Pendant Lamp Glow */}
        <div className="absolute -top-16 left-1/2 -translate-x-1/2 w-[340px] h-[340px] rounded-full bg-gradient-to-b from-amber-300/35 via-amber-500/15 to-transparent blur-3xl" />

        {/* Vintage Hanging Lamp Fixture Silhouette */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 flex flex-col items-center">
          <div className="w-0.5 h-10 bg-gradient-to-b from-slate-700 to-amber-400/40" />
          <div className="w-24 h-4 bg-gradient-to-b from-slate-900 to-amber-950/60 rounded-t-full border-t border-amber-500/30" />
          <div className="w-8 h-2 bg-amber-400/80 rounded-full blur-[1px] shadow-[0_0_15px_#F59E0B]" />
        </div>

        {/* Dark Textured Wood & Brick Backing */}
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-amber-950/20 via-slate-950/95 to-black" />

        {/* Subtle Barber Chair Shadow / Silhouette in deep background */}
        <div className="absolute bottom-16 left-1/2 -translate-x-1/2 w-64 h-72 opacity-25 flex flex-col items-center justify-end">
          {/* Headrest */}
          <div className="w-16 h-8 rounded-t-xl bg-slate-800 border-t border-slate-700/50 mb-1" />
          {/* Backrest with tufted stitching pattern */}
          <div className="w-40 h-28 rounded-2xl bg-gradient-to-b from-slate-800 to-slate-900 border border-slate-700/40 shadow-2xl relative">
            <div className="absolute inset-2 border border-slate-700/30 rounded-xl" />
          </div>
          {/* Armrests */}
          <div className="w-52 h-4 bg-slate-800 rounded-full my-1 shadow-md" />
          {/* Hydraulic Base */}
          <div className="w-6 h-12 bg-slate-700" />
          <div className="w-36 h-4 bg-gradient-to-r from-slate-800 via-slate-700 to-slate-800 rounded-full shadow-lg" />
        </div>

        {/* Ambient Dark Scrim Vignette */}
        <div className="absolute inset-0 bg-gradient-to-b from-slate-950/40 via-transparent to-slate-950/90" />
      </div>

      {/* Top Mobile Status Bar */}
      <div className="relative z-20 pt-4 px-7 flex items-center justify-between text-xs font-semibold tracking-tight text-white/90">
        <span>9:41</span>
        <div className="flex items-center gap-1.5">
          <Wifi className="w-3.5 h-3.5" />
          <Battery className="w-4 h-4 fill-white" />
        </div>
      </div>

      {/* Replay/Skip Animation Pill Trigger (Top Right) */}
      <div className="relative z-20 px-6 pt-2 flex justify-end">
        <button
          onClick={handleSkipOrReplay}
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/10 hover:bg-white/20 text-[10px] font-semibold text-slate-300 transition-colors backdrop-blur-md cursor-pointer border border-white/10"
        >
          <RotateCcw className="w-3 h-3" />
          <span>{loadingPhase === 'loading' ? 'Skip' : 'Replay Loading'}</span>
        </button>
      </div>

      {/* Center Main Content: Loading State OR Ready Splash Presentation */}
      <div className="relative z-10 flex flex-col items-center justify-center px-6 text-center my-auto min-h-[380px]">
        <AnimatePresence mode="wait">
          {loadingPhase === 'loading' ? (
            /* COOL BARBER POLE LOADING ANIMATION */
            <motion.div
              key="loading-state"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95, transition: { duration: 0.25 } }}
              className="flex flex-col items-center justify-center w-full max-w-xs"
            >
              {/* Glowing Barber Pole Loading Hub */}
              <div className="relative mb-6">
                {/* Outer spinning aura ring */}
                <motion.div
                  animate={{ rotate: 360 }}
                  transition={{ repeat: Infinity, duration: 4, ease: 'linear' }}
                  className="absolute -inset-4 rounded-3xl border border-dashed border-amber-400/30"
                />

                {/* Glassmorphic Illuminated Capsule */}
                <div className="relative w-24 h-32 rounded-3xl bg-white/10 backdrop-blur-xl border border-white/20 shadow-[0_0_35px_rgba(245,158,11,0.25)] flex items-center justify-center p-2">
                  <AnimatedBarberPole size="lg" isSpinning speed="fast" />
                </div>
              </div>

              {/* Progress Text & Scissor Accent */}
              <div className="flex items-center gap-1.5 text-amber-400 text-xs font-bold uppercase tracking-wider mb-2">
                <Scissors className="w-3.5 h-3.5 animate-bounce" />
                <span>{loadingText}</span>
              </div>

              {/* High-Tech Loading Progress Bar */}
              <div className="w-48 h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-white/10 p-0.5">
                <motion.div
                  className="h-full bg-gradient-to-r from-red-500 via-white to-blue-500 rounded-full"
                  style={{ width: `${progress}%` }}
                  transition={{ ease: 'easeOut', duration: 0.2 }}
                />
              </div>

              <span className="text-[11px] font-mono text-slate-400 mt-2">
                {progress}%
              </span>
            </motion.div>
          ) : (
            /* COOL ENTRY ANIMATION INTO SPLASH SCREEN */
            <motion.div
              key="ready-state"
              initial={{ opacity: 0, y: 15 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
              className="flex flex-col items-center justify-center"
            >
              {/* Glassmorphic Insignia with Active Spinning Barber Pole */}
              <motion.div
                initial={{ scale: 0.8, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ type: 'spring', stiffness: 260, damping: 20 }}
                className="w-20 h-24 rounded-2xl bg-white/10 backdrop-blur-xl border border-white/25 shadow-[0_10px_35px_rgba(0,0,0,0.5)] flex items-center justify-center mb-6 transition-transform hover:scale-105 duration-300"
              >
                <AnimatedBarberPole size="md" isSpinning speed="normal" />
              </motion.div>

              {/* Brand Name with Staggered Fade & Shadow */}
              <motion.h1
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.15, duration: 0.4 }}
                className="text-4xl sm:text-5xl font-black tracking-tight text-white drop-shadow-lg"
              >
                Barberly
              </motion.h1>

              {/* Tagline */}
              <motion.p
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25, duration: 0.4 }}
                className="mt-2 text-base text-slate-200 font-medium tracking-normal drop-shadow"
              >
                Your turn, your style.
              </motion.p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom CTA Area */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3, duration: 0.4 }}
        className="relative z-10 p-6 pb-10 space-y-3 max-w-sm mx-auto w-full"
      >
        <button
          onClick={() => setScreen('home')}
          className="w-full py-4 px-6 bg-white hover:bg-slate-100 active:scale-[0.98] text-slate-950 text-base font-bold rounded-full shadow-2xl transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span>Get Started</span>
          <Sparkles className="w-4 h-4 text-amber-500" />
        </button>

        <button
          onClick={() => setScreen('home')}
          className="w-full py-2.5 text-center text-sm font-semibold text-white/80 hover:text-white transition-colors cursor-pointer"
        >
          Log In
        </button>
      </motion.div>
    </div>
  );
};
