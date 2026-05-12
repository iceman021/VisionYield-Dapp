import React, { useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { AlertTriangle, ShieldAlert, Lock, X, Brain } from 'lucide-react';

/**
 * CriticalFatigueAlert — full-screen red emergency overlay.
 *
 * Shown when tier-3 burnout (≥85%) fires. Aggressive pulsing red visual
 * with a "Lock Funds Now" CTA that opens the deposit modal.
 */
export default function CriticalFatigueAlert({ visible, onLockFunds, onDismiss }) {
  const dismissTimerRef = useRef(null);

  // Auto-dismiss after 25 seconds if user does nothing
  useEffect(() => {
    if (visible) {
      dismissTimerRef.current = setTimeout(() => onDismiss(), 25000);
    }
    return () => {
      if (dismissTimerRef.current) clearTimeout(dismissTimerRef.current);
    };
  }, [visible, onDismiss]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          className="fixed inset-0 z-[9999] flex items-center justify-center p-4"
          style={{ backdropFilter: 'blur(12px)', WebkitBackdropFilter: 'blur(12px)' }}
        >
          {/* Animated red backdrop pulse */}
          <motion.div
            className="absolute inset-0"
            animate={{
              background: [
                'radial-gradient(ellipse at center, rgba(220,38,38,0.25) 0%, rgba(0,0,0,0.85) 70%)',
                'radial-gradient(ellipse at center, rgba(239,68,68,0.35) 0%, rgba(0,0,0,0.88) 70%)',
                'radial-gradient(ellipse at center, rgba(220,38,38,0.25) 0%, rgba(0,0,0,0.85) 70%)',
              ],
            }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* Red scan lines (subtle CRT effect) */}
          <div
            className="absolute inset-0 pointer-events-none opacity-[0.03]"
            style={{
              backgroundImage: 'repeating-linear-gradient(0deg, transparent, transparent 2px, rgba(239,68,68,0.5) 2px, rgba(239,68,68,0.5) 4px)',
            }}
          />

          {/* Corner vignette glow */}
          <motion.div
            className="absolute top-0 left-0 w-72 h-72 pointer-events-none"
            animate={{ opacity: [0.15, 0.3, 0.15] }}
            transition={{ duration: 2, repeat: Infinity }}
            style={{ background: 'radial-gradient(circle at top left, rgba(239,68,68,0.4), transparent 70%)' }}
          />
          <motion.div
            className="absolute bottom-0 right-0 w-72 h-72 pointer-events-none"
            animate={{ opacity: [0.1, 0.25, 0.1] }}
            transition={{ duration: 2, repeat: Infinity, delay: 0.6 }}
            style={{ background: 'radial-gradient(circle at bottom right, rgba(239,68,68,0.35), transparent 70%)' }}
          />

          {/* Main card */}
          <motion.div
            initial={{ scale: 0.88, y: 20 }}
            animate={{ scale: 1, y: 0 }}
            exit={{ scale: 0.92, y: 10 }}
            transition={{ type: 'spring', stiffness: 340, damping: 26 }}
            className="relative max-w-md w-full rounded-3xl overflow-hidden"
            style={{
              background: 'linear-gradient(160deg, rgba(30,8,8,0.97) 0%, rgba(15,2,2,0.98) 100%)',
              border: '1.5px solid rgba(239,68,68,0.45)',
              boxShadow: '0 0 80px rgba(239,68,68,0.25), 0 0 160px rgba(220,38,38,0.12), inset 0 1px 0 rgba(239,68,68,0.2)',
            }}
          >
            {/* Top shimmer */}
            <motion.div
              className="absolute top-0 left-0 right-0 h-px"
              animate={{ opacity: [0.4, 1, 0.4] }}
              transition={{ duration: 1.5, repeat: Infinity }}
              style={{ background: 'linear-gradient(90deg, transparent 0%, #ef4444 50%, transparent 100%)' }}
            />

            {/* Close button */}
            <button
              onClick={onDismiss}
              className="absolute top-4 right-4 z-20 p-1.5 rounded-lg transition-colors hover:bg-white/10"
              style={{ color: 'rgba(239,68,68,0.6)' }}
            >
              <X size={16} />
            </button>

            <div className="relative z-10 px-6 pt-7 pb-6 text-center">
              {/* Pulsing icon */}
              <motion.div
                animate={{
                  scale: [1, 1.08, 1],
                  boxShadow: [
                    '0 0 20px rgba(239,68,68,0.3), 0 0 60px rgba(239,68,68,0.15)',
                    '0 0 30px rgba(239,68,68,0.5), 0 0 80px rgba(239,68,68,0.25)',
                    '0 0 20px rgba(239,68,68,0.3), 0 0 60px rgba(239,68,68,0.15)',
                  ],
                }}
                transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
                className="w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-5"
                style={{
                  background: 'linear-gradient(135deg, rgba(239,68,68,0.25), rgba(185,28,28,0.2))',
                  border: '1.5px solid rgba(239,68,68,0.5)',
                }}
              >
                <ShieldAlert size={28} className="text-red-400" />
              </motion.div>

              {/* Warning badge */}
              <motion.div
                animate={{ opacity: [1, 0.6, 1] }}
                transition={{ duration: 1.1, repeat: Infinity }}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full mb-4"
                style={{ background: 'rgba(239,68,68,0.15)', border: '1px solid rgba(239,68,68,0.35)' }}
              >
                <AlertTriangle size={11} className="text-red-400" />
                <span className="text-xs font-black text-red-400 uppercase tracking-[0.15em]">
                  Tier 3 Alert
                </span>
              </motion.div>

              {/* Headline */}
              <h2
                className="text-xl sm:text-2xl font-black font-cyber leading-tight mb-3"
                style={{
                  background: 'linear-gradient(135deg, #fca5a5 0%, #ef4444 50%, #dc2626 100%)',
                  WebkitBackgroundClip: 'text',
                  backgroundClip: 'text',
                  WebkitTextFillColor: 'transparent',
                  color: 'transparent',
                }}
              >
                CRITICAL FATIGUE DETECTED
              </h2>

              {/* Body */}
              <p className="text-sm text-red-200/80 leading-relaxed mb-2 max-w-sm mx-auto">
                Trading function impaired. Your burnout risk has exceeded safe thresholds.
              </p>
              <p className="text-xs text-red-300/50 leading-relaxed mb-6 max-w-sm mx-auto">
                Mandatory capital lock recommended. Remove access to your trading capital before
                your next impulse costs you more than a break ever could.
              </p>

              {/* Metrics strip */}
              <div
                className="flex items-center justify-center gap-4 mb-6 py-3 px-4 rounded-xl"
                style={{ background: 'rgba(239,68,68,0.06)', border: '1px solid rgba(239,68,68,0.15)' }}
              >
                <div className="flex items-center gap-1.5">
                  <Brain size={12} className="text-red-500" />
                  <span className="text-xs text-red-300 font-semibold">Burnout: 92%+</span>
                </div>
                <div className="w-px h-4" style={{ background: 'rgba(239,68,68,0.2)' }} />
                <div className="flex items-center gap-1.5">
                  <AlertTriangle size={12} className="text-red-500" />
                  <span className="text-xs text-red-300 font-semibold">Panic Regime</span>
                </div>
              </div>

              {/* Lock Funds CTA */}
              <motion.button
                onClick={() => {
                  onLockFunds();
                  onDismiss();
                }}
                animate={{
                  boxShadow: [
                    '0 0 16px rgba(239,68,68,0.35), 0 4px 24px rgba(220,38,28,0.2)',
                    '0 0 32px rgba(239,68,68,0.55), 0 4px 36px rgba(220,38,28,0.35)',
                    '0 0 16px rgba(239,68,68,0.35), 0 4px 24px rgba(220,38,28,0.2)',
                  ],
                }}
                transition={{ duration: 1.5, repeat: Infinity }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.97 }}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 px-6 rounded-2xl font-bold text-sm text-white transition-colors"
                style={{
                  background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 50%, #991b1b 100%)',
                  border: '1.5px solid rgba(239,68,68,0.6)',
                }}
              >
                <Lock size={16} />
                Lock Funds Now — Protect Capital
              </motion.button>

              {/* Dismiss link */}
              <button
                onClick={onDismiss}
                className="mt-3 text-xs text-red-500/40 hover:text-red-400/60 transition-colors"
              >
                I accept the risk — dismiss
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
