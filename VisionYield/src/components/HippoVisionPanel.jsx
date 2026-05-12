/**
 * HippoVisionPanel — The "HippoVision AI" tab.
 *
 * UI polish:
 *  • 2-second "calculating" skeleton with scanning-line animation on mount
 *  • Dynamic risk colors: Green (0-40) → Orange (41-75) → Pulsing Red (76-100)
 *  • Animated gauge glow + regime badge spring entrance
 */
import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimationFrame } from 'framer-motion';
import {
  Brain, Waves, Zap, Activity, TrendingDown, TrendingUp,
  RefreshCw, AlertCircle, BarChart3, Droplets, ArrowUpDown, Leaf,
  Bell, BellOff,
} from 'lucide-react';
import { useHippoVision } from '../hooks/useHippoVision';
import KaminoVaultRouter from './KaminoVaultRouter';
import { useAlertSystem } from '../hooks/useAlertSystem';

// ── risk color helpers ──────────────────────────────────────
function getRiskColor(value) {
  if (value >= 76) return '#ef4444';
  if (value >= 41) return '#f97316';
  return '#22c55e';
}
function getRiskGlow(value) {
  if (value >= 76) return 'rgba(239,68,68,0.55)';
  if (value >= 41) return 'rgba(249,115,22,0.5)';
  return 'rgba(34,197,94,0.45)';
}
function getRiskLabel(value) {
  if (value >= 76) return 'Critical Risk';
  if (value >= 41) return 'Moderate Risk';
  return 'Low Risk';
}

// ── scanning skeleton ────────────────────────────────────────
function ScanningLoader() {
  const [scanY, setScanY] = useState(0);
  const startRef = useRef(null);

  useAnimationFrame((t) => {
    if (startRef.current === null) startRef.current = t;
    const elapsed = (t - startRef.current) % 1600;
    setScanY((elapsed / 1600) * 100);
  });

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.4 } }}
      className="glass-card p-5 space-y-4"
    >
      {/* Header shimmer */}
      <div className="flex items-center gap-3 mb-1">
        <div className="w-10 h-10 rounded-xl bg-purple-900/40 border border-purple-800/40 flex items-center justify-center">
          <motion.div
            animate={{ opacity: [0.4, 1, 0.4] }}
            transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
          >
            <Brain size={18} className="text-purple-400" />
          </motion.div>
        </div>
        <div className="space-y-1.5">
          <motion.div
            className="h-3 rounded-full w-40"
            style={{ background: 'rgba(167,139,250,0.2)' }}
            animate={{ opacity: [0.4, 0.9, 0.4] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut' }}
          />
          <motion.div
            className="h-2 rounded-full w-28"
            style={{ background: 'rgba(167,139,250,0.12)' }}
            animate={{ opacity: [0.3, 0.7, 0.3] }}
            transition={{ duration: 1.4, repeat: Infinity, ease: 'easeInOut', delay: 0.2 }}
          />
        </div>
      </div>

      {/* Scanning card */}
      <div
        className="relative rounded-2xl overflow-hidden"
        style={{
          background: 'rgba(167,139,250,0.05)',
          border: '1px solid rgba(167,139,250,0.18)',
          minHeight: 140,
        }}
      >
        {/* Sweeping scan line */}
        <div
          className="absolute left-0 right-0 pointer-events-none"
          style={{
            top: `${scanY}%`,
            height: 2,
            background: 'linear-gradient(90deg, transparent 0%, rgba(167,139,250,0.85) 40%, rgba(20,184,166,0.95) 60%, transparent 100%)',
            boxShadow: '0 0 14px rgba(167,139,250,0.7), 0 0 28px rgba(20,184,166,0.5)',
            filter: 'blur(0.4px)',
          }}
        />
        {/* Glow trail */}
        <div
          className="absolute left-0 right-0 pointer-events-none"
          style={{
            top: `${Math.max(0, scanY - 10)}%`,
            height: `${Math.min(scanY, 10)}%`,
            background: 'linear-gradient(180deg, transparent, rgba(167,139,250,0.07))',
          }}
        />

        <div className="relative z-10 p-5 flex flex-col sm:flex-row items-center gap-6">
          {/* Gauge placeholder */}
          <div className="flex flex-col items-center gap-3 flex-shrink-0">
            <div className="relative w-[130px] h-[72px]">
              <svg width="130" height="72" viewBox="0 0 130 72" className="overflow-visible">
                <path d="M 10 65 A 52 52 0 0 1 120 65" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="10" strokeLinecap="round" />
              </svg>
              <motion.div
                className="absolute inset-0 flex flex-col items-center justify-end pb-1"
                animate={{ opacity: [0.3, 0.8, 0.3] }}
                transition={{ duration: 1.1, repeat: Infinity }}
              >
                <span className="text-sm text-purple-400 font-mono tracking-widest">· · ·</span>
              </motion.div>
            </div>
            <motion.div
              className="h-5 rounded-full w-28"
              style={{ background: 'rgba(167,139,250,0.15)' }}
              animate={{ opacity: [0.3, 0.8, 0.3] }}
              transition={{ duration: 1.3, repeat: Infinity, delay: 0.1 }}
            />
          </div>

          {/* Bars placeholder */}
          <div className="flex-1 w-full space-y-3">
            {[80, 65, 45, 55].map((w, i) => (
              <div key={i} className="space-y-1.5">
                <motion.div
                  className="h-2.5 rounded-full"
                  style={{ background: 'rgba(255,255,255,0.07)', width: `${w}%` }}
                  animate={{ opacity: [0.3, 0.7, 0.3] }}
                  transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.15 }}
                />
                <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
                  <motion.div
                    className="h-full rounded-full bg-white/10"
                    animate={{ width: ['0%', `${40 + i * 12}%`] }}
                    transition={{ duration: 1.5, ease: 'easeOut', delay: 0.4 + i * 0.1 }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Status text */}
      <motion.div
        className="flex items-center justify-center gap-2 py-2"
        animate={{ opacity: [0.5, 1, 0.5] }}
        transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
      >
        <motion.div
          className="w-1.5 h-1.5 rounded-full bg-purple-400"
          animate={{ scale: [1, 1.5, 1] }}
          transition={{ duration: 0.8, repeat: Infinity }}
        />
        <span className="text-xs font-semibold text-purple-300 tracking-widest uppercase">
          Analyzing On-chain Data…
        </span>
        <motion.div
          className="w-1.5 h-1.5 rounded-full bg-teal-400"
          animate={{ scale: [1, 1.5, 1] }}
          transition={{ duration: 0.8, repeat: Infinity, delay: 0.35 }}
        />
      </motion.div>

      {/* Narrative placeholder */}
      <div
        className="p-4 rounded-2xl space-y-2"
        style={{ background: 'rgba(255,255,255,0.025)', border: '1px solid rgba(255,255,255,0.06)' }}
      >
        {[40, 100, 82, 60].map((w, i) => (
          <motion.div
            key={i}
            className="h-2.5 rounded-full"
            style={{ background: 'rgba(255,255,255,0.06)', width: `${w}%` }}
            animate={{ opacity: [0.3, 0.65, 0.3] }}
            transition={{ duration: 1.3, repeat: Infinity, delay: i * 0.18 }}
          />
        ))}
      </div>
    </motion.div>
  );
}

// ── gauge arc SVG ──────────────────────────────────────────────
function RiskGauge({ value, isCritical }) {
  const RADIUS = 52;
  const CIRCUMFERENCE = Math.PI * RADIUS;
  const dash = (value / 100) * CIRCUMFERENCE;
  const color = getRiskColor(value);
  const glow  = getRiskGlow(value);

  return (
    <svg width="130" height="72" viewBox="0 0 130 72" className="overflow-visible">
      {/* Track */}
      <path
        d="M 10 65 A 52 52 0 0 1 120 65"
        fill="none"
        stroke="rgba(255,255,255,0.08)"
        strokeWidth="10"
        strokeLinecap="round"
      />
      {/* Glow halo (wider, blurred) */}
      <motion.path
        d="M 10 65 A 52 52 0 0 1 120 65"
        fill="none"
        stroke={color}
        strokeWidth="18"
        strokeLinecap="round"
        strokeDasharray={`${CIRCUMFERENCE}`}
        initial={{ strokeDashoffset: CIRCUMFERENCE }}
        animate={{
          strokeDashoffset: CIRCUMFERENCE - dash,
          opacity: isCritical ? [0.14, 0.32, 0.14] : 0.18,
        }}
        transition={{
          strokeDashoffset: { duration: 1.4, ease: 'easeOut' },
          opacity: isCritical ? { duration: 1.1, repeat: Infinity, ease: 'easeInOut' } : {},
        }}
        style={{ filter: 'blur(5px)' }}
      />
      {/* Main fill */}
      <motion.path
        d="M 10 65 A 52 52 0 0 1 120 65"
        fill="none"
        stroke={color}
        strokeWidth="10"
        strokeLinecap="round"
        strokeDasharray={`${CIRCUMFERENCE}`}
        initial={{ strokeDashoffset: CIRCUMFERENCE }}
        animate={{ strokeDashoffset: CIRCUMFERENCE - dash }}
        transition={{ duration: 1.4, ease: 'easeOut' }}
        style={{ filter: `drop-shadow(0 0 10px ${glow})` }}
      />
      {/* Score */}
      <motion.text
        x="65" y="58"
        textAnchor="middle"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 0.65 }}
        style={{ fontFamily: 'Orbitron, monospace', fontWeight: 700, fontSize: 20, fill: color }}
      >
        {Math.round(value)}%
      </motion.text>
      <text
        x="65" y="74"
        textAnchor="middle"
        style={{ fontFamily: 'Space Grotesk, sans-serif', fontSize: 9, fill: 'rgba(148,163,184,0.8)', letterSpacing: '0.08em', textTransform: 'uppercase' }}
      >
        BURNOUT RISK
      </text>
    </svg>
  );
}

// ── mini metric bar ────────────────────────────────────────────
function MetricBar({ label, value, color, icon: Icon, delay = 0 }) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <Icon size={11} style={{ color }} />
          <span className="text-xs text-slate-400">{label}</span>
        </div>
        <motion.span
          className="text-xs font-semibold"
          style={{ color }}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.3 }}
        >
          {Math.round(value)}%
        </motion.span>
      </div>
      <div className="h-1.5 rounded-full bg-white/5 overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: color, boxShadow: `0 0 8px ${color}95` }}
          initial={{ width: 0 }}
          animate={{ width: `${value}%` }}
          transition={{ duration: 1.1, ease: 'easeOut', delay }}
        />
      </div>
    </div>
  );
}

// ── regime badge ───────────────────────────────────────────────
const REGIME_META = {
  panicDowntrend:   { label: 'Panic Downtrend',    color: '#ef4444', Icon: TrendingDown, bg: 'rgba(239,68,68,0.1)'   },
  sidewaysVolatile: { label: 'Sideways Volatility', color: '#f97316', Icon: ArrowUpDown,  bg: 'rgba(249,115,22,0.1)' },
  bullishMomentum:  { label: 'Bullish Momentum',    color: '#22c55e', Icon: TrendingUp,   bg: 'rgba(34,197,94,0.1)'  },
};

function RegimeBadge({ regime }) {
  const meta = REGIME_META[regime] || REGIME_META.bullishMomentum;
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.82 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ delay: 0.55, type: 'spring', stiffness: 320 }}
      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold"
      style={{ background: meta.bg, color: meta.color, border: `1px solid ${meta.color}35` }}
    >
      <meta.Icon size={11} /> {meta.label}
    </motion.div>
  );
}

// ── critical pulse overlay ─────────────────────────────────────
function CriticalPulse({ active }) {
  if (!active) return null;
  return (
    <motion.div
      className="pointer-events-none absolute inset-0 rounded-2xl"
      animate={{ boxShadow: ['0 0 0px rgba(239,68,68,0)', '0 0 22px rgba(239,68,68,0.28)', '0 0 0px rgba(239,68,68,0)'] }}
      transition={{ duration: 1.6, repeat: Infinity, ease: 'easeInOut' }}
    />
  );
}

// ── token row (Birdeye: Token | Price | 24h % | Volume | Liquidity) ─────
function TokenRow({ token, index }) {
  // null means the API returned no change data (not the same as 0%)
  const change = token.priceChange24h;
  const hasChange = change !== null && change !== undefined;
  const color = !hasChange ? '#64748b' : change >= 0 ? '#22c55e' : '#ef4444';
  const p = token.priceUsd ?? 0;
  const displayPrice = p === 0 ? '—' : p < 0.0001 ? p.toFixed(8).replace(/0+$/, '') : p < 0.01 ? p.toFixed(6) : p < 1 ? p.toFixed(4) : p.toFixed(3);
  const fmtM = v => v >= 1e9 ? `${(v / 1e9).toFixed(1)}B` : v >= 1e6 ? `${(v / 1e6).toFixed(1)}M` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}K` : `${v.toFixed(0)}`;

  return (
    <motion.div
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ delay: index * 0.07, duration: 0.3 }}
      className="grid items-center py-2.5 border-b"
      style={{ borderColor: 'rgba(255,255,255,0.05)', gridTemplateColumns: '5.5rem 1fr 5rem 5rem 5rem' }}
    >
      <div className="flex items-center gap-2 min-w-0">
        {token.logoURI && (
          <img src={token.logoURI} alt={token.symbol} className="w-5 h-5 rounded-full flex-shrink-0" onError={e => { e.currentTarget.style.display = 'none'; }} />
        )}
        <span className="text-xs font-semibold text-white truncate">{token.symbol}</span>
      </div>
      <span className="text-xs text-slate-400 tabular-nums">${displayPrice}</span>
      <span className="text-xs font-semibold text-right tabular-nums" style={{ color }}>
        {!hasChange ? '—' : `${change >= 0 ? '+' : ''}${change.toFixed(2)}%`}
      </span>
      <span className="text-xs text-slate-500 text-right hidden sm:block tabular-nums">
        {token.volume24h > 0 ? `${fmtM(token.volume24h)}` : '—'}
      </span>
      <span className="text-xs text-slate-600 text-right hidden sm:block tabular-nums">
        {token.liquidity > 0 ? `${fmtM(token.liquidity)}` : '—'}
      </span>
    </motion.div>
  );
}

// ── alerts toggle strip ─────────────────────────────────────────────────
function AlertsStrip({ enabled, onToggle }) {
  return (
    <div
      className="flex items-center justify-between px-4 py-3 rounded-2xl"
      style={{
        background: 'rgba(20,184,166,0.05)',
        border: '1px solid rgba(20,184,166,0.18)',
        backdropFilter: 'blur(8px)',
      }}
    >
      <div className="flex items-center gap-2 min-w-0">
        <Bell size={13} className="text-teal-400 flex-shrink-0" />
        <span className="text-xs text-slate-300 leading-snug">
          <span className="font-semibold text-teal-300">Smart Alerts Active</span>
          {' '}— VisionYield will notify you by desktop notification and audio alarm
          when your burnout risk escalates. Allow notifications when prompted for full protection.
        </span>
      </div>
      <button
        onClick={onToggle}
        className="ml-3 flex items-center gap-2 flex-shrink-0 text-xs font-semibold rounded-lg px-2.5 py-1.5 transition-all"
        style={{
          background: enabled ? 'rgba(20,184,166,0.15)' : 'rgba(100,116,139,0.15)',
          border: `1px solid ${enabled ? 'rgba(20,184,166,0.35)' : 'rgba(100,116,139,0.25)'}`,
          color: enabled ? '#2dd4bf' : '#64748b',
        }}
        title={enabled ? 'Disable alerts' : 'Enable alerts'}
      >
        {enabled ? <Bell size={11} /> : <BellOff size={11} />}
        <span className="hidden sm:inline">{enabled ? 'ON' : 'OFF'}</span>
        {/* Toggle pill */}
        <span
          className="inline-block w-7 h-4 rounded-full relative transition-colors duration-200"
          style={{ background: enabled ? '#14b8a6' : '#475569' }}
        >
          <span
            className="absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all duration-200"
            style={{ left: enabled ? '14px' : '2px' }}
          />
        </span>
      </button>
    </div>
  );
}

// ── main ──────────────────────────────────────────────────────────────
export default function HippoVisionPanel() {
  const {
    loading, burnoutRisk, marketRegime, whaleIndex, networkStress,
    volumeSpike, liquidityDepth, currentTPS, prediction,
    recommendedVault, tokens, lastUpdated, error, refetch,
    triggerDemoSpike,
  } = useHippoVision();

  // Listen for hidden demo-spike event dispatched by logo click.
  // Also reset tier-fired refs so the alarm fires fresh on every demo click.
  const demoResetRef = useRef(null);
  demoResetRef.current = () => {
    tier2FiredRef.current = false;
    tier3FiredRef.current = false;
    triggerDemoSpike();
  };
  useEffect(() => {
    const handler = () => { demoResetRef.current?.(); };
    window.addEventListener('visionyield:demoSpike', handler);
    return () => window.removeEventListener('visionyield:demoSpike', handler);
  }, []);

  // ── 2-second "calculating" intro on mount ──────────────────
  const [isCalculating, setIsCalculating] = useState(true);
  useEffect(() => {
    const t = setTimeout(() => setIsCalculating(false), 2000);
    return () => clearTimeout(t);
  }, []);

  const showSkeleton = loading || isCalculating;

  const pulseColor  = getRiskColor(burnoutRisk);
  const pulseGlow   = getRiskGlow(burnoutRisk);

  // ── Custom alert threshold — user-controlled circuit breaker ──
  const [alertThreshold, setAlertThreshold] = useState(() => {
    const saved = localStorage.getItem('visionyield-alert-threshold');
    return saved ? Number(saved) : 85;
  });
  const handleThresholdChange = (e) => {
    const v = Number(e.target.value);
    setAlertThreshold(v);
    localStorage.setItem('visionyield-alert-threshold', String(v));
  };

  // ── 3-tier thresholds (tier3 uses user-defined alertThreshold) ──
  const isTier1     = burnoutRisk >= 60 && burnoutRisk < 75;  // visual only
  const isTier2     = burnoutRisk >= 75 && burnoutRisk < alertThreshold;  // 2-beep + notification
  const isTier3     = burnoutRisk >= alertThreshold;            // 3-urgent + emergency button
  const isCritical  = burnoutRisk >= 75;                       // red zone
  const isModerate  = burnoutRisk >= 41 && burnoutRisk < 75;   // orange zone

  // ── 3-tier alarm triggers — fire once per band crossing ────
  const { alertsEnabled, toggleAlerts, triggerTier2, triggerTier3 } = useAlertSystem();
  const tier2FiredRef = useRef(false);
  const tier3FiredRef = useRef(false);

  useEffect(() => {
    if (showSkeleton) return;

    if (isTier3 && !tier3FiredRef.current) {
      tier3FiredRef.current = true;
      tier2FiredRef.current = true; // don't double-fire tier2 when 85+ is hit
      triggerTier3();
      // Dispatch event so Dashboard can show the full-screen critical fatigue overlay
      window.dispatchEvent(new CustomEvent('visionyield:criticalFatigue'));
    } else if (isTier2 && !tier2FiredRef.current) {
      tier2FiredRef.current = true;
      triggerTier2();
    }

    if (!isCritical) {
      tier2FiredRef.current = false;
      tier3FiredRef.current = false;
    }
  }, [isTier2, isTier3, isCritical, showSkeleton, triggerTier2, triggerTier3]);

  const handleFocusBreak = () => {
    window.dispatchEvent(new CustomEvent('visionyield:openBreakModal'));
  };

  return (
    <div className="space-y-4">
      {/* ── Section header ── */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center"
            style={{ background: 'rgba(167,139,250,0.15)', border: '1px solid rgba(167,139,250,0.3)' }}
          >
            <motion.div
              animate={isCritical ? { rotate: [0, -5, 5, -5, 0] } : {}}
              transition={{ duration: 0.5, repeat: isCritical ? Infinity : 0, repeatDelay: 2.5 }}
            >
              <Brain size={20} className="text-purple-400" />
            </motion.div>
          </div>
          <div>
            <h2 className="font-bold text-white text-base font-cyber tracking-wide">VisionYield AI</h2>
            <p className="text-xs text-slate-500">Whale Panic &amp; Market Psychology Index</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {!showSkeleton && lastUpdated && (
            <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-slate-600 hidden sm:block">
              {lastUpdated.toLocaleTimeString()}
            </motion.span>
          )}
          <button
            onClick={() => { setIsCalculating(true); setTimeout(() => setIsCalculating(false), 2000); refetch(); }}
            disabled={showSkeleton}
            className="p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-purple-400 transition-colors"
          >
            <RefreshCw size={13} className={showSkeleton ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* ── Smart Alerts notification strip ── */}
      <AlertsStrip enabled={alertsEnabled} onToggle={toggleAlerts} />

      {error && !showSkeleton && (
        <div
          className="flex items-center gap-2 px-3 py-2.5 rounded-xl text-xs text-yellow-400"
          style={{ background: 'rgba(251,191,36,0.08)', border: '1px solid rgba(251,191,36,0.2)' }}
        >
          <AlertCircle size={13} /> Partial data — some feeds unavailable. Showing cached analysis.
        </div>
      )}

      {/* ── Main: skeleton OR live data ── */}
      <AnimatePresence mode="wait">
        {showSkeleton ? (
          <ScanningLoader key="scanner" />
        ) : (
          <motion.div
            key="live"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, ease: 'easeOut' }}
            className="space-y-5"
          >
            {/* ── Gauge + metric bars ── */}
            <div
              className="glass-card p-5 relative overflow-hidden"
              style={{
                borderColor: `${pulseColor}25`,
                boxShadow: `0 0 32px ${pulseGlow}18`,
              }}
            >
              <CriticalPulse active={isCritical} />

              {/* Tier 1 (60–74%) — slow orange glow pulse on the gauge ring track */}
              {isTier1 && (
                <motion.div
                  className="pointer-events-none absolute inset-0 rounded-2xl"
                  animate={{ boxShadow: ['0 0 0px rgba(249,115,22,0)', '0 0 18px rgba(249,115,22,0.22)', '0 0 0px rgba(249,115,22,0)'] }}
                  transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
                />
              )}

              {/* Risk level pill in-flow header */}
              <div className="flex items-start justify-between mb-4">
                <p className="text-xs text-slate-500 font-semibold uppercase tracking-wider">AI Fatigue Score</p>
                <motion.div
                  className="px-2.5 py-1 rounded-full text-xs font-bold uppercase tracking-wider flex-shrink-0"
                  style={{ background: `${pulseColor}15`, color: pulseColor, border: `1px solid ${pulseColor}38` }}
                  animate={isCritical ? { opacity: [1, 0.5, 1], scale: [1, 1.04, 1] } : {}}
                  transition={{ duration: 1.2, repeat: isCritical ? Infinity : 0 }}
                >
                  {getRiskLabel(burnoutRisk)}
                </motion.div>
              </div>

              {/* Tier 1 inline warning banner */}
              <AnimatePresence>
                {isTier1 && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="mb-4 px-3 py-2.5 rounded-xl flex items-center gap-2"
                    style={{ background: 'rgba(249,115,22,0.08)', border: '1px solid rgba(249,115,22,0.2)' }}
                  >
                    <Zap size={13} className="text-orange-400 flex-shrink-0" />
                    <span className="text-xs text-orange-300">Stress climbing. Consider a break soon.</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6">
                {/* Gauge */}
                <div className="flex flex-col items-center gap-2 flex-shrink-0">
                  <RiskGauge value={burnoutRisk} isCritical={isCritical} />
                  <RegimeBadge regime={marketRegime} />
                </div>

                {/* Metric bars */}
                <div className="flex-1 w-full min-w-0 space-y-3">
                  <MetricBar label="Whale Panic Pressure" value={whaleIndex}     color="#ef4444" icon={Waves}    delay={0}   />
                  <MetricBar label="Volume Spike %"        value={volumeSpike}   color="#f97316" icon={BarChart3} delay={0.1} />
                  <MetricBar label="Network Congestion"    value={networkStress}  color="#a78bfa" icon={Zap}      delay={0.2} />
                  <MetricBar label="Liquidity Stress"      value={liquidityDepth} color="#60a5fa" icon={Droplets} delay={0.3} />
                  {currentTPS > 0 && (
                    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.55 }} className="flex items-center gap-1.5 pt-1">
                      <Activity size={11} className="text-purple-400" />
                      <span className="text-xs text-slate-500">
                        Quicknode: <span className="text-purple-300 font-semibold">{currentTPS.toLocaleString()} TPS</span> live
                      </span>
                    </motion.div>
                  )}
                </div>
              </div>

              {/* ── Custom Alert Threshold Slider ── */}
              <motion.div
                initial={{ opacity: 0, y: 4 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.48 }}
                className="mt-5 pt-4"
                style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-1.5">
                    <AlertCircle size={11} className="text-red-400" />
                    <span className="text-xs text-slate-400 font-medium">Alert Threshold</span>
                  </div>
                  <span
                    className="text-xs font-bold tabular-nums px-2 py-0.5 rounded-full"
                    style={{
                      background: `${getRiskColor(alertThreshold)}15`,
                      color: getRiskColor(alertThreshold),
                      border: `1px solid ${getRiskColor(alertThreshold)}35`,
                    }}
                  >
                    {alertThreshold}%
                  </span>
                </div>
                <div className="relative">
                  <input
                    type="range"
                    min={70}
                    max={95}
                    step={1}
                    value={alertThreshold}
                    onChange={handleThresholdChange}
                    className="w-full h-1.5 rounded-full appearance-none cursor-pointer"
                    style={{
                      background: `linear-gradient(to right, #ef4444 0%, #ef4444 ${((alertThreshold - 70) / 25) * 100}%, rgba(255,255,255,0.08) ${((alertThreshold - 70) / 25) * 100}%, rgba(255,255,255,0.08) 100%)`,
                      WebkitAppearance: 'none',
                    }}
                  />
                  {/* Tick labels */}
                  <div className="flex items-center justify-between mt-1">
                    <span className="text-xs text-slate-600">70%</span>
                    <span className="text-xs text-slate-600">Sensitive</span>
                    <span className="text-xs text-slate-600">95%</span>
                  </div>
                </div>
                <p className="text-xs text-slate-600 mt-1.5 leading-snug">
                  Critical alert and red modal trigger when burnout hits this threshold.
                </p>
              </motion.div>

              {/* ── Burnout intervention CTA ── */}
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.55 }}
                className="mt-4 pt-4"
                style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
              >
                {isTier3 ? (
                  /* Tier 3 (85%+) — pulsing red Emergency Lock button */
                  <div className="space-y-3">
                    <motion.div
                      animate={{ opacity: [1, 0.75, 1] }}
                      transition={{ duration: 1.4, repeat: Infinity }}
                      className="flex items-center gap-3 px-4 py-3 rounded-xl"
                      style={{ background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)' }}
                    >
                      <AlertCircle size={15} className="text-red-400 flex-shrink-0" />
                      <p className="text-xs text-red-300 leading-snug">
                        <span className="font-bold text-red-400">CRITICAL Burnout Detected.</span>{' '}
                        Lock your capital in Kamino NOW. Your brain is cooked.
                      </p>
                    </motion.div>
                    <motion.button
                      onClick={handleFocusBreak}
                      animate={{ boxShadow: ['0 0 16px rgba(239,68,68,0.3)', '0 0 36px rgba(239,68,68,0.6)', '0 0 16px rgba(239,68,68,0.3)'] }}
                      transition={{ duration: 1.2, repeat: Infinity }}
                      whileTap={{ scale: 0.97 }}
                      className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-2xl font-bold text-sm text-white"
                      style={{
                        background: 'linear-gradient(135deg, #dc2626, #b91c1c)',
                        border: '1px solid rgba(239,68,68,0.5)',
                      }}
                    >
                      <AlertCircle size={15} />
                      Emergency Kamino Lock — Protect Capital
                    </motion.button>
                  </div>
                ) : (
                  /* Tier 1/2 or healthy — standard Focus Break CTA */
                  <motion.button
                    onClick={handleFocusBreak}
                    whileHover={{ y: -1, boxShadow: '0 0 32px rgba(20,184,166,0.45)' }}
                    whileTap={{ scale: 0.98 }}
                    className="w-full flex items-center justify-center gap-2 py-3 px-5 rounded-2xl font-semibold text-sm text-white transition-colors duration-200"
                    style={{
                      background: 'linear-gradient(135deg, #14b8a6, #0d9488)',
                      border: '1px solid rgba(20,184,166,0.5)',
                      boxShadow: '0 0 22px rgba(20,184,166,0.3)',
                    }}
                  >
                    <Leaf size={15} />
                    Start 20-Min Focus Break
                    {(isTier2 || isModerate) && (
                      <span
                        className="ml-1 text-xs px-1.5 py-0.5 rounded-full font-bold"
                        style={{ background: 'rgba(249,115,22,0.25)', color: '#fb923c', border: '1px solid rgba(249,115,22,0.3)' }}
                      >
                        Recommended
                      </span>
                    )}
                  </motion.button>
                )}
              </motion.div>
            </div>

            {/* ── AI Prediction narrative ── */}
            {prediction && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="p-5 rounded-2xl relative overflow-hidden"
                style={{
                  background: `${pulseColor}08`,
                  border: `1px solid ${pulseColor}28`,
                  boxShadow: `0 0 40px ${pulseColor}14`,
                }}
              >
                <motion.div
                  className="absolute -top-8 -left-8 w-32 h-32 rounded-full blur-3xl"
                  style={{ background: pulseColor }}
                  animate={isCritical ? { opacity: [0.12, 0.24, 0.12] } : isModerate ? { opacity: [0.07, 0.15, 0.07] } : { opacity: 0.1 }}
                  transition={{ duration: 2, repeat: isCritical || isModerate ? Infinity : 0 }}
                />
                <div className="relative z-10">
                  <div className="flex items-center gap-2 mb-3">
                    <motion.div animate={isCritical ? { scale: [1, 1.18, 1] } : {}} transition={{ duration: 1, repeat: isCritical ? Infinity : 0 }}>
                      <Brain size={14} style={{ color: pulseColor }} />
                    </motion.div>
                    <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: pulseColor }}>
                      VisionYield AI Prediction
                    </span>
                  </div>
                  <p className="text-sm text-slate-200 leading-relaxed">{prediction}</p>
                  <p
                    className="text-xs text-slate-500 italic leading-relaxed mt-3 pt-3"
                    style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}
                  >
                    Locking your USDC now removes the temptation to deploy capital while your judgment is compromised.
                  </p>
                </div>
              </motion.div>
            )}

            {/* ── Token intelligence table — Birdeye ── */}
            {tokens.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.3 }}
                className="glass-card p-5 relative overflow-hidden"
              >
                {/* Header */}
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <BarChart3 size={14} className="text-teal-400" />
                    <span className="text-xs font-semibold text-slate-300 uppercase tracking-wider">
                      Onchain Intelligence — Powered by Birdeye
                      <span className="text-teal-400"> ◆</span>
                    </span>
                  </div>
                  {/* Birdeye badge */}
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded-full flex-shrink-0"
                    style={{ background: 'rgba(20,184,166,0.12)', color: '#2dd4bf', border: '1px solid rgba(20,184,166,0.28)' }}
                  >
                    ◆ Birdeye
                  </span>
                </div>

                {/* Column headers */}
                <div
                  className="grid items-center pb-2 mb-1"
                  style={{ gridTemplateColumns: '5.5rem 1fr 5rem 5rem 5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
                >
                  <span className="text-xs text-slate-600">Token</span>
                  <span className="text-xs text-slate-600">Price</span>
                  <span className="text-xs text-slate-600 text-right">24h %</span>
                  <span className="text-xs text-slate-600 text-right hidden sm:block">Volume</span>
                  <span className="text-xs text-slate-600 text-right hidden sm:block">Liquidity</span>
                </div>

                {tokens.map((t, i) => <TokenRow key={`${t.symbol}-${t.mint}`} token={t} index={i} />)}
              </motion.div>
            )}

            {/* ── Kamino Vault Router (Emergency Lock lives here) ── */}
            <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.38 }}>
              <KaminoVaultRouter
                recommendedVault={recommendedVault}
                marketRegime={marketRegime}
                burnoutRisk={burnoutRisk}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
