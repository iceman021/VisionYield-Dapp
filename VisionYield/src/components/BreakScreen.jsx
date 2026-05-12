import React, { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Moon, Wifi, CheckCircle, ArrowRight, ExternalLink, Plus } from 'lucide-react';

function OrbitalRing({ radius, duration, delay, color, size = 6 }) {
  return (
    <div
      className="absolute rounded-full border"
      style={{
        width: `${radius * 2}px`,
        height: `${radius * 2}px`,
        top: '50%',
        left: '50%',
        transform: 'translate(-50%, -50%)',
        borderColor: `${color}25`,
      }}
    >
      <div
        className="absolute rounded-full"
        style={{
          width: `${size}px`,
          height: `${size}px`,
          background: color,
          boxShadow: `0 0 8px ${color}`,
          top: '50%',
          left: '50%',
          marginLeft: `${radius - size / 2}px`,
          marginTop: `-${size / 2}px`,
          animation: `orbit ${duration}s linear ${delay}s infinite`,
          transformOrigin: `-${radius - size / 2}px 50%`,
        }}
      />
    </div>
  );
}

function CircularProgress({ progress, radius = 100 }) {
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (progress / 100) * circumference;

  return (
    <svg width={radius * 2 + 40} height={radius * 2 + 40} className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
      <circle
        cx={radius + 20}
        cy={radius + 20}
        r={radius}
        fill="none"
        stroke="rgba(20,184,166,0.08)"
        strokeWidth="3"
      />
      <motion.circle
        cx={radius + 20}
        cy={radius + 20}
        r={radius}
        fill="none"
        stroke="url(#tealGradient)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={strokeDashoffset}
        transform={`rotate(-90 ${radius + 20} ${radius + 20})`}
        transition={{ duration: 0.5 }}
      />
      <defs>
        <linearGradient id="tealGradient" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#0d9488" />
          <stop offset="100%" stopColor="#2dd4bf" />
        </linearGradient>
      </defs>
    </svg>
  );
}

export default function BreakScreen({ isOnBreak, breakComplete, minutes, seconds, progress, depositAmount, yieldEarned, onCancel, onComplete, onExtend, txSignature, vaultApy = 4.2, durationSeconds = 1200 }) {
  const breakMinutes = Math.round(durationSeconds / 60);
  const [withdrawing, setWithdrawing] = useState(false);

  // Capture elapsed seconds BEFORE the 2.5s withdrawal animation so the
  // History tab records how long the user actually lasted on this break.
  const handleCancel = async () => {
    const elapsed = durationSeconds - (minutes * 60 + seconds);
    setWithdrawing(true);
    await new Promise(r => setTimeout(r, 2500));
    setWithdrawing(false);
    onCancel(elapsed);
  };

  const stars = useMemo(() => Array.from({ length: 80 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    y: Math.random() * 100,
    size: Math.random() * 2 + 0.5,
    opacity: Math.random() * 0.6 + 0.1,
    delay: Math.random() * 5,
    duration: Math.random() * 3 + 2,
  })), []);

  if (!isOnBreak && !breakComplete) return null;

  return (
    <div className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden" style={{ background: 'radial-gradient(ellipse at top, #060d16 0%, #020408 70%)' }}>
      {/* Stars */}
      {stars.map(s => (
        <div
          key={s.id}
          className="absolute rounded-full"
          style={{
            left: `${s.x}%`, top: `${s.y}%`,
            width: `${s.size}px`, height: `${s.size}px`,
            background: s.size > 1.5 ? `rgba(20,184,166,${s.opacity})` : `rgba(255,255,255,${s.opacity})`,
            animation: `twinkle ${s.duration}s ease-in-out ${s.delay}s infinite`,
          }}
        />
      ))}

      {/* Ambient glow */}
      <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at center, rgba(20,184,166,0.06) 0%, transparent 60%)' }} />

      <AnimatePresence mode="wait">
        {breakComplete ? (
          // Success screen
          <motion.div
            key="complete"
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.9 }}
            className="text-center px-8 max-w-sm w-full"
          >
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 200, delay: 0.1 }}
              className="w-24 h-24 rounded-3xl flex items-center justify-center mx-auto mb-6"
              style={{ background: 'rgba(20,184,166,0.15)', border: '2px solid rgba(20,184,166,0.4)', boxShadow: '0 0 40px rgba(20,184,166,0.3)' }}
            >
              <CheckCircle size={44} className="text-teal-400" />
            </motion.div>

            <h2 className="text-3xl font-bold text-white mb-2">Recovery Complete</h2>
            <p className="text-slate-400 text-sm mb-8">Your mind is refreshed. Here's what your USDC earned:</p>

            <div className="glass-card-teal p-5 mb-6 text-left">
              <div className="flex justify-between items-center mb-3">
                <span className="text-slate-400 text-sm">Deposited</span>
                <span className="text-white font-semibold">${depositAmount.toFixed(2)} USDC</span>
              </div>
              <div className="flex justify-between items-center mb-3">
                <span className="text-slate-400 text-sm">Break Duration</span>
                <span className="text-white font-semibold">{breakMinutes} minutes</span>
              </div>
              <div className="h-px bg-white/10 my-3" />
              <div className="flex justify-between items-center">
                <span className="text-teal-400 text-sm font-medium">Yield Earned</span>
                <span className="text-teal-300 font-bold text-lg">+${yieldEarned.toFixed(6)} USDC</span>
              </div>
            </div>

            {txSignature && (
              <a
                href={`https://solscan.io/tx/${txSignature}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2 text-sm text-teal-400 hover:text-teal-300 transition-colors mb-6"
              >
                <ExternalLink size={13} />
                View on Solscan
              </a>
            )}

            <button onClick={onComplete} className="btn-teal w-full flex items-center justify-center gap-2">
              Return to Dashboard <ArrowRight size={16} />
            </button>
          </motion.div>
        ) : (
          // Break countdown screen
          <motion.div
            key="break"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="text-center px-8 max-w-md w-full"
          >
            {/* Header */}
            <motion.div initial={{ y: -20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}>
              <div className="flex items-center justify-center gap-2 mb-2">
                <Moon size={18} className="text-teal-400" />
                <span className="text-teal-400 font-semibold text-sm tracking-widest uppercase">Recovery Break Active</span>
              </div>
              <p className="text-slate-500 text-sm mb-10">Step away from the screen. Your USDC is working for you.</p>
            </motion.div>

            {/* Clock visualization */}
            <div className="relative flex items-center justify-center mb-10" style={{ height: '280px' }}>
              {/* Orbital rings */}
              <OrbitalRing radius={130} duration={25} delay={0} color="#14b8a6" size={5} />
              <OrbitalRing radius={100} duration={18} delay={-5} color="#0d9488" size={4} />
              <OrbitalRing radius={70} duration={12} delay={-2} color="#2dd4bf" size={6} />

              {/* Progress circle */}
              <CircularProgress progress={progress} radius={55} />

              {/* Center timer */}
              <div className="relative z-10 text-center">
                <div
                  className="text-5xl font-bold font-mono tabular-nums teal-text-glow"
                  style={{ color: '#e2e8f0' }}
                >
                  {String(minutes).padStart(2, '0')}:{String(seconds).padStart(2, '0')}
                </div>
                <div className="text-teal-500 text-xs mt-1 font-medium">remaining</div>
              </div>
            </div>

            {/* Stats row */}
            <div className="grid grid-cols-3 gap-3 mb-8">
              <div className="glass-card p-3 text-center">
                <div className="text-teal-400 font-bold">${depositAmount.toFixed(0)}</div>
                <div className="text-slate-500 text-xs">in vault</div>
              </div>
              <div className="glass-card p-3 text-center">
                <div className="text-teal-400 font-bold">{vaultApy}%</div>
                <div className="text-slate-500 text-xs">APY</div>
              </div>
              <div className="glass-card p-3 text-center flex items-center justify-center gap-1">
                <Wifi size={12} className="text-teal-400 animate-pulse" />
                <div className="text-xs text-teal-400">earning</div>
              </div>
            </div>

            {/* Tips */}
            <div className="glass-card p-4 mb-6 text-left" style={{ borderColor: 'rgba(20,184,166,0.1)' }}>
              <p className="text-slate-500 text-xs leading-relaxed">
                <span className="text-slate-400">Rest Tip:</span> Look 20 feet away for 20 seconds to reset your eyes. Walk around. Hydrate. Your portfolio will still be there.
              </p>
            </div>

            {/* Extend Break + Share on X row */}
            <div className="flex items-center justify-center gap-3 mb-5">
              {onExtend && (
                <button
                  onClick={() => onExtend(10 * 60)}
                  disabled={withdrawing}
                  className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200"
                  style={{
                    background: 'rgba(20,184,166,0.1)',
                    border: '1px solid rgba(20,184,166,0.3)',
                    color: '#2dd4bf',
                  }}
                >
                  <Plus size={14} />
                  Extend 10 min
                </button>
              )}

              <a
                href="https://twitter.com/intent/tweet?text=Market%20stress%20spiked%20and%20I%20almost%20revenge%20traded.%20@VisionYield%20just%20algorithmically%20locked%20my%20capital%20in%20Kamino%20to%20protect%20my%20portfolio.%20Yield%20>%20Emotions.%20🛡️"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center gap-2.5 px-5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 group"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid rgba(255,255,255,0.12)',
                  color: '#e2e8f0',
                  backdropFilter: 'blur(8px)',
                }}
                onMouseEnter={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.12)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.25)'; e.currentTarget.style.boxShadow = '0 0 20px rgba(255,255,255,0.08)'; }}
                onMouseLeave={e => { e.currentTarget.style.background = 'rgba(255,255,255,0.06)'; e.currentTarget.style.borderColor = 'rgba(255,255,255,0.12)'; e.currentTarget.style.boxShadow = 'none'; }}
              >
                <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" className="flex-shrink-0">
                  <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
                </svg>
                Share on X
                <ExternalLink size={12} className="opacity-50 group-hover:opacity-80 transition-opacity" />
              </a>
            </div>

            {/* Cancel with simulated withdrawal */}
            <button
              onClick={handleCancel}
              disabled={withdrawing}
              className="text-slate-600 text-xs hover:text-slate-400 transition-colors"
            >
              {withdrawing ? (
                <span className="flex items-center justify-center gap-2 text-amber-400">
                  <span className="w-3 h-3 border-2 border-amber-400/30 border-t-amber-400 rounded-full animate-spin" />
                  Withdrawing from Kamino...
                </span>
              ) : (
                'Cancel break (USDC will not be deposited)'
              )}
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
