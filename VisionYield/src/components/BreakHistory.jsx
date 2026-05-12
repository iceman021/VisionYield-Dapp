import React from 'react';
import { motion } from 'framer-motion';
import { History, CheckCircle, Clock, ExternalLink, TrendingUp, Leaf, Zap, Award, Timer } from 'lucide-react';
import { format } from 'date-fns';

const STRESS_LABELS = {
  low:    { color: '#2dd4bf', label: 'Low',    bg: 'rgba(20,184,166,0.1)'  },
  medium: { color: '#fbbf24', label: 'Medium', bg: 'rgba(251,191,36,0.1)'  },
  high:   { color: '#f87171', label: 'High',   bg: 'rgba(248,113,113,0.1)' },
};

const QUOTES = [
  "The market will still be there after your break. Your clarity won't if you don't take one.",
  "Every break is a deposit into your long-term performance account.",
  "Rest is not a luxury — it's leverage. The best traders protect their edge by protecting their mind.",
  "A refreshed mind sees opportunities a fatigued one misses.",
  "You cannot pour from an empty cup. Refill before the next trade.",
];

export default function BreakHistory({ sessions = [], stats = null, loading = false }) {
  // Always derive totals from the sessions array — the single source of truth.
  // The `users` table may lag behind or never update if a break was cancelled mid-flow.
  // We take the MAX of sessions-derived vs stats-stored to cover both bases.
  const sessionsCount     = sessions.length;
  const sessionsYield     = sessions.reduce((sum, s) => sum + (s.yield_earned || 0), 0);
  const totalBreaks       = Math.max(sessionsCount, stats?.total_breaks_taken ?? 0);
  const totalYield        = Math.max(sessionsYield, stats?.total_yield_earned_usdc ?? 0);
  const totalDeposited    = sessions.reduce((sum, s) => sum + (s.usdc_deposited || 0), 0);
  const completed         = sessions.filter(s => s.completed).length;
  const completionRate    = sessions.length > 0 ? Math.round((completed / sessions.length) * 100) : 0;

  const quoteIdx = totalBreaks % QUOTES.length;
  const quote = QUOTES[quoteIdx];

  const STAT_CARDS = [
    {
      icon: Leaf,
      label: 'Total Breaks',
      value: totalBreaks,
      format: v => v,
      color: '#14b8a6',
      bg: 'rgba(20,184,166,0.07)',
      border: 'rgba(20,184,166,0.22)',
    },
    {
      icon: TrendingUp,
      label: 'Total Yield',
      value: totalYield,
      format: v => `${v.toFixed(4)}`,
      color: '#a78bfa',
      bg: 'rgba(167,139,250,0.07)',
      border: 'rgba(167,139,250,0.22)',
    },
    {
      icon: Zap,
      label: 'USDC Deployed',
      value: totalDeposited,
      format: v => `${v.toFixed(2)}`,
      color: '#34d399',
      bg: 'rgba(52,211,153,0.07)',
      border: 'rgba(52,211,153,0.22)',
    },
    {
      icon: Award,
      label: 'Completion',
      value: completionRate,
      format: v => `${v}%`,
      color: '#f97316',
      bg: 'rgba(249,115,22,0.07)',
      border: 'rgba(249,115,22,0.22)',
    },
  ];

  return (
    <div className="space-y-5">
      {/* ── Header ── */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: 'rgba(20,184,166,0.12)', border: '1px solid rgba(20,184,166,0.3)' }}>
          <History size={18} className="text-teal-400" />
        </div>
        <div>
          <h3 className="font-semibold text-white text-sm">Recovery History</h3>
          <p className="text-xs text-slate-500">Your lifetime burnout protection sessions</p>
        </div>
      </div>

      {/* ── Lifetime stats 2×2 grid ── */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {STAT_CARDS.map(({ icon: Icon, label, value, format: fmt, color, bg, border }, i) => (
          <motion.div
            key={label}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.06 }}
            className="rounded-2xl p-4 text-center card-hover-glow"
            style={{ background: bg, border: `1px solid ${border}`, backdropFilter: 'blur(10px)' }}
          >
            <div className="w-7 h-7 rounded-lg flex items-center justify-center mx-auto mb-2" style={{ background: `${color}18`, border: `1px solid ${color}35` }}>
              <Icon size={13} style={{ color }} />
            </div>
            <div className="text-lg font-bold font-cyber" style={{ color }}>
              {loading ? <span className="opacity-30">—</span> : fmt(value)}
            </div>
            <div className="text-xs text-slate-500 mt-0.5 leading-tight">{label}</div>
          </motion.div>
        ))}
      </div>

      {/* ── Motivational quote ── */}
      {totalBreaks > 0 && (
        <motion.div
          initial={{ opacity: 0, y: 6 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="px-5 py-4 rounded-2xl relative overflow-hidden"
          style={{
            background: 'linear-gradient(135deg, rgba(20,184,166,0.06) 0%, rgba(167,139,250,0.05) 100%)',
            border: '1px solid rgba(20,184,166,0.18)',
          }}
        >
          <div className="absolute -top-3 -right-3 w-16 h-16 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.1) 0%, transparent 70%)' }} />
          <p className="text-xs text-slate-400 italic leading-relaxed relative z-10">"{quote}"</p>
        </motion.div>
      )}

      {/* ── Session table ── */}
      <div className="glass-card p-5">
        <div className="text-xs font-medium uppercase tracking-widest text-slate-500 mb-4">Recent Sessions</div>

        {loading ? (
          <div className="space-y-2">
            {[0, 1, 2].map(i => <div key={i} className="h-14 rounded-xl bg-white/5 animate-pulse" />)}
          </div>
        ) : sessions.length === 0 ? (
          <div className="text-center py-8">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center mx-auto mb-3" style={{ background: 'rgba(20,184,166,0.08)', border: '1px solid rgba(20,184,166,0.2)' }}>
              <Clock size={20} className="text-teal-700" />
            </div>
            <p className="text-slate-400 text-sm font-medium">No sessions yet</p>
            <p className="text-slate-600 text-xs mt-1">Your first recovery break will appear here.</p>
          </div>
        ) : (
          <>
            {/* Column headers */}
            <div
              className="grid text-xs text-slate-600 font-medium pb-2 mb-1"
              style={{ gridTemplateColumns: '1.6rem 1fr 3.5rem 3.5rem 4rem 4.5rem 3.5rem 1.5rem', borderBottom: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span />
              <span>Date</span>
              <span className="text-center">Target</span>
              <span className="text-center">Actual</span>
              <span className="text-right">USDC</span>
              <span className="text-right">Yield</span>
              <span className="text-center">Risk</span>
              <span />
            </div>

            <div className="space-y-1.5">
              {sessions.map((session, i) => {
                const stress = STRESS_LABELS[session.market_condition] || STRESS_LABELS.low;
                const dur = session.duration || 1200;
                const durLabel = dur >= 3600
                  ? `${Math.floor(dur / 3600)}h ${Math.round((dur % 3600) / 60)}m`
                  : `${Math.round(dur / 60)} min`;

                // Actual time spent — falls back to target duration for
                // completed sessions or historical rows without the field.
                const actual = session.actual_duration != null
                  ? session.actual_duration
                  : (session.completed ? dur : dur);
                const actualLabel = actual >= 3600
                  ? `${Math.floor(actual / 3600)}h ${Math.round((actual % 3600) / 60)}m`
                  : actual >= 60
                    ? `${Math.floor(actual / 60)}m ${actual % 60}s`
                    : `${actual}s`;

                // Highlight early withdrawals where actual < target
                const isEarly = actual < dur;

                return (
                  <motion.div
                    key={session.id || i}
                    initial={{ opacity: 0, x: -10 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.045 }}
                    className="grid items-center py-2.5 rounded-xl px-1"
                    style={{
                      gridTemplateColumns: '1.6rem 1fr 3.5rem 3.5rem 4rem 4.5rem 3.5rem 1.5rem',
                      background: 'rgba(255,255,255,0.025)',
                    }}
                  >
                    {/* Status icon */}
                    <div className="flex justify-center">
                      {session.completed
                        ? <CheckCircle size={13} className="text-teal-400" />
                        : <Clock size={13} className="text-slate-500" />}
                    </div>

                    {/* Date */}
                    <span className="text-xs text-slate-400 truncate">
                      {session.started_at
                        ? format(new Date(session.started_at), 'MMM d, HH:mm')
                        : 'Unknown'}
                    </span>

                    {/* Target duration */}
                    <span className="text-xs text-slate-500 text-center tabular-nums flex items-center justify-center gap-1">
                      <Timer size={10} className="text-slate-600 flex-shrink-0" />
                      {durLabel}
                    </span>

                    {/* Actual duration */}
                    <span
                      className="text-xs text-center tabular-nums font-medium"
                      style={{ color: isEarly ? '#fbbf24' : '#2dd4bf' }}
                      title={isEarly ? 'Withdrew early' : 'Completed full break'}
                    >
                      {actualLabel}
                    </span>

                    {/* USDC deposited */}
                    <span className="text-xs font-semibold text-white text-right tabular-nums">
                      ${(session.usdc_deposited || 0).toFixed(2)}
                    </span>

                    {/* Yield earned */}
                    <span className="text-xs font-semibold text-right tabular-nums" style={{ color: '#2dd4bf' }}>
                      +${(session.yield_earned || 0).toFixed(6)}
                    </span>

                    {/* Risk badge */}
                    <div className="flex justify-center">
                      <span
                        className="text-xs px-1.5 py-0.5 rounded-full font-medium"
                        style={{ background: stress.bg, color: stress.color, border: `1px solid ${stress.color}30` }}
                      >
                        {stress.label}
                      </span>
                    </div>

                    {/* Tx link */}
                    <div className="flex justify-center">
                      {session.kamino_tx_signature ? (
                        <a
                          href={`https://solscan.io/tx/${session.kamino_tx_signature}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-slate-600 hover:text-teal-400 transition-colors"
                        >
                          <ExternalLink size={11} />
                        </a>
                      ) : <span />}
                    </div>
                  </motion.div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
