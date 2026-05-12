import React from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Activity, TrendingUp, TrendingDown, AlertTriangle, RefreshCw, Clock } from 'lucide-react';
import { useMarketStress } from '../hooks/useMarketStress';
import { format } from 'date-fns';

const stressColors = {
  low: { bg: 'rgba(20,184,166,0.08)', border: 'rgba(20,184,166,0.2)', text: '#2dd4bf', label: 'Low Stress', bar: '#14b8a6' },
  medium: { bg: 'rgba(251,191,36,0.08)', border: 'rgba(251,191,36,0.2)', text: '#fbbf24', label: 'Moderate Stress', bar: '#f59e0b' },
  high: { bg: 'rgba(239,68,68,0.08)', border: 'rgba(239,68,68,0.2)', text: '#f87171', label: 'High Stress', bar: '#ef4444' },
};

export default function MarketStressWidget({ onStressDetected }) {
  const { tokens, stressLevel, stressScore, loading, lastUpdated, alertVisible, dismissAlert, refetch } = useMarketStress();
  const colors = stressColors[stressLevel] || stressColors.low;

  const stressBarWidth = Math.min((stressScore / 10) * 100, 100);

  return (
    <div className="glass-card p-6 relative overflow-hidden" style={{ borderColor: colors.border, background: colors.bg }}>
      {/* Glow top accent */}
      <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${colors.bar}, transparent)` }} />

      {/* Header */}
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: colors.bg, border: `1px solid ${colors.border}` }}>
            <Activity size={18} style={{ color: colors.text }} />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm tracking-wide">Market Stress Indicator</h3>
            <p className="text-xs text-slate-500">Real-time volatility tracking</p>
          </div>
        </div>
        <button
          onClick={refetch}
          className="p-2 rounded-lg transition-colors hover:bg-white/5 text-slate-500 hover:text-teal-400"
          title="Refresh"
        >
          <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {/* High Stress Alert */}
      <AnimatePresence>
        {alertVisible && stressLevel === 'high' && (
          <motion.div
            initial={{ opacity: 0, y: -10, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.95 }}
            className="mb-4 p-4 rounded-xl stress-alert cursor-pointer"
            onClick={() => { onStressDetected?.(); dismissAlert(); }}
          >
            <div className="flex items-start gap-3">
              <AlertTriangle size={18} className="text-teal-400 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-teal-300 font-semibold text-sm">High Stress Detected</p>
                <p className="text-teal-400/80 text-xs mt-0.5">Recommend 20-Min Screen Break — click to start earning yield</p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stress Score */}
      <div className="mb-5">
        <div className="flex items-center justify-between mb-2">
          <span className="text-xs text-slate-400 font-medium">Stress Score</span>
          <div className="flex items-center gap-2">
            <span className="font-bold text-lg" style={{ color: colors.text }}>{stressScore.toFixed(1)}</span>
            <span className="text-xs px-2 py-0.5 rounded-full font-semibold" style={{ background: colors.bg, color: colors.text, border: `1px solid ${colors.border}` }}>
              {colors.label}
            </span>
          </div>
        </div>
        <div className="h-2 bg-white/5 rounded-full overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: `linear-gradient(90deg, ${colors.bar}80, ${colors.bar})` }}
            initial={{ width: 0 }}
            animate={{ width: `${stressBarWidth}%` }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className="text-xs text-slate-600">Calm</span>
          <span className="text-xs text-slate-600">Extreme</span>
        </div>
      </div>

      {/* Token Grid */}
      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2].map(i => (
            <div key={i} className="h-12 rounded-lg bg-white/5 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-2">
          {tokens.map(token => {
            const isUp = token.priceChange24h >= 0;
            const absChange = Math.abs(token.priceChange24h);
            const displayPrice = token.price === 0 ? '—'
              : token.price >= 1 ? `${token.price.toFixed(2)}`
              : token.price >= 0.0001 ? `${token.price.toFixed(6)}`
              : `${token.price.toExponential(2)}`;
            return (
              <div key={token.mint} className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-full overflow-hidden bg-teal-900/50 flex-shrink-0 flex items-center justify-center">
                    {token.icon ? (
                      <img src={token.icon} alt={token.symbol} className="w-full h-full object-cover" onError={e => { e.currentTarget.style.display = 'none'; }} />
                    ) : (
                      <span className="text-xs font-bold text-teal-300">{token.symbol[0]}</span>
                    )}
                  </div>
                  <div>
                    <span className="text-sm font-medium text-white">{token.symbol}</span>
                    <div className="text-xs text-slate-500">{displayPrice}</div>
                  </div>
                </div>
                <div className="text-right">
                  <div className={`flex items-center gap-1 text-sm font-semibold ${isUp ? 'text-emerald-400' : 'text-red-400'}`}>
                    {isUp ? <TrendingUp size={13} /> : <TrendingDown size={13} />}
                    {token.priceChange24h === 0 ? '—' : `${absChange.toFixed(2)}%`}
                  </div>
                  <div className="text-xs text-slate-600">24h</div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Last updated */}
      {lastUpdated && (
        <div className="flex items-center gap-1.5 mt-4 text-slate-600 text-xs">
          <Clock size={11} />
          <span>Updated {format(lastUpdated, 'HH:mm:ss')}</span>
        </div>
      )}
    </div>
  );
}
