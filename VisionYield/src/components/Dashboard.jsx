import React, { useState, useEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useWallet } from '@solana/wallet-adapter-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { Eye, Leaf, ShieldCheck, BarChart2, Sparkles, Wallet, Zap, Brain, Lock, Key, Code2, Menu, X } from 'lucide-react';

import StarField from './StarField';
import MarketStressWidget from './MarketStressWidget';
import WalletPanel from './WalletPanel';
import BreakModal from './BreakModal';
import BreakScreen from './BreakScreen';
import BreakHistory from './BreakHistory';
import NavTabs from './NavTabs';
import HippoVisionPanel from './HippoVisionPanel';
import CriticalFatigueAlert from './CriticalFatigueAlert';

import { useBreakSession } from '../hooks/useBreakSession';
import { useUserStats } from '../hooks/useUserStats';
import { useMarketStress } from '../hooks/useMarketStress';
import { useAlertSystem } from '../hooks/useAlertSystem';

const CONTAINER = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { staggerChildren: 0.08, delayChildren: 0.1 } },
};
const ITEM = { hidden: { opacity: 0, y: 16 }, visible: { opacity: 1, y: 0 } };

const HOW_IT_WORKS = [
  {
    step: '01',
    icon: Brain,
    title: 'Detect Stress',
    desc: 'VisionYield monitors live Jupiter price data across SOL, JUP, and BONK to compute a real-time market stress score.',
    color: '#a78bfa',
    accentGlow: 'rgba(167,139,250,0.18)',
  },
  {
    step: '02',
    icon: Wallet,
    title: 'Deploy USDC',
    desc: 'Your trading reserve is locked safely in Kamino — out of reach from impulse decisions, earning yield while you recover.',
    color: '#14b8a6',
    accentGlow: 'rgba(20,184,166,0.18)',
  },
  {
    step: '03',
    icon: Zap,
    title: 'Earn While You Rest',
    desc: 'Take a screen break. Your USDC earns ~4% APY in low-risk vaults, or up to 12% in automated liquidity strategies. Return refreshed with more capital.',
    color: '#34d399',
    accentGlow: 'rgba(52,211,153,0.18)',
  },
];

const TRUST_ITEMS = [
  {
    icon: Lock,
    title: 'Non-Custodial by Design',
    color: '#14b8a6',
    desc: 'VisionYield never holds your funds. Deposits go directly to Kamino\'s audited smart contracts on Solana — we have zero custody at any point.',
  },
  {
    icon: Key,
    title: 'Your Keys, Always',
    color: '#a78bfa',
    desc: 'Withdrawals are permissionless. You can pull your USDC at any moment — no lock-in, no approval process, no counterparty.',
  },
  {
    icon: Code2,
    title: 'AI Nudges, You Decide',
    color: '#f97316',
    desc: 'Our burnout score is a psychological tool, not a command. You voluntarily deploy capital using DeFi to solve human psychology.',
  },
];

// Gradient span helper — eliminates the background-box rendering bug
// caused by WebkitTextFillColor without the standard backgroundClip
function GradientText({ from, to, children }) {
  return (
    <span
      style={{
        background: `linear-gradient(135deg, ${from}, ${to})`,
        WebkitBackgroundClip: 'text',
        backgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        color: 'transparent',
        display: 'inline',
      }}
    >
      {children}
    </span>
  );
}

export default function Dashboard() {
  const { publicKey, connected } = useWallet();
  const walletAddress = publicKey?.toBase58();
  const [modalOpen, setModalOpen] = useState(false);
  const [lastTxSig, setLastTxSig] = useState(null);

  // Permanently dark mode — light theme removed
  const isDark = true;

  const { stressLevel, stressScore } = useMarketStress();
  const { stats, sessions, loading: statsLoading, refetch: refetchStats, addLocalSession } = useUserStats(walletAddress);
  const {
    isOnBreak, breakComplete, minutes, seconds, progress,
    depositAmount, yieldEarned, vaultApy, durationSeconds,
    startBreak, extendBreak, cancelBreak, resetBreak,
  } = useBreakSession(walletAddress);

  // Alert system — break-complete notification fires when timer hits 00:00
  const { triggerBreakComplete } = useAlertSystem();
  const breakCompleteTriggeredRef = React.useRef(false);
  useEffect(() => {
    if (breakComplete && !breakCompleteTriggeredRef.current) {
      breakCompleteTriggeredRef.current = true;
      triggerBreakComplete();
    }
    if (!breakComplete) {
      breakCompleteTriggeredRef.current = false;
    }
  }, [breakComplete, triggerBreakComplete]);

  // Listen for the Focus Break CTA dispatched from HippoVisionPanel
  useEffect(() => {
    const handler = () => setModalOpen(true);
    window.addEventListener('visionyield:openBreakModal', handler);
    return () => window.removeEventListener('visionyield:openBreakModal', handler);
  }, []);

  // Critical fatigue full-screen red alert — triggered by tier-3 burnout
  const [criticalAlertVisible, setCriticalAlertVisible] = useState(false);
  useEffect(() => {
    const handler = () => setCriticalAlertVisible(true);
    window.addEventListener('visionyield:criticalFatigue', handler);
    return () => window.removeEventListener('visionyield:criticalFatigue', handler);
  }, []);

  const handleStartBreak = async (amount, condition, txSig, vaultConfig = {}) => {
    setLastTxSig(txSig);
    await startBreak(amount, condition, txSig, vaultConfig);
  };

  // Early withdrawal — BreakScreen passes elapsed seconds before the 2.5s animation
  const handleCancelBreak = (elapsedSeconds = 0) => {
    addLocalSession({
      id: `local-${Date.now()}`,
      wallet_address: walletAddress,
      market_condition: stressLevel,
      duration: durationSeconds,
      actual_duration: elapsedSeconds,
      usdc_deposited: depositAmount,
      yield_earned: 0,
      completed: false,
      started_at: new Date(Date.now() - elapsedSeconds * 1000).toISOString(),
      completed_at: new Date().toISOString(),
      kamino_tx_signature: lastTxSig,
    });
    cancelBreak();
    refetchStats();
  };

  const handleBreakComplete = () => {
    // Timer ran to zero — actual duration equals target duration.
    addLocalSession({
      id: `local-${Date.now()}`,
      wallet_address: walletAddress,
      market_condition: stressLevel,
      duration: durationSeconds,
      actual_duration: durationSeconds,
      usdc_deposited: depositAmount,
      yield_earned: yieldEarned,
      completed: true,
      started_at: new Date(Date.now() - durationSeconds * 1000).toISOString(),
      completed_at: new Date().toISOString(),
      kamino_tx_signature: lastTxSig,
    });
    resetBreak();
    refetchStats();
  };

  const [activeTab, setActiveTab] = useState('radar');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [navDropdownOpen, setNavDropdownOpen] = useState(false);
  const navDropdownRef = useRef(null);
  const [chainBannerDismissed, setChainBannerDismissed] = useState(false);

  // Close nav dropdown on outside click
  useEffect(() => {
    const handler = (e) => {
      if (navDropdownRef.current && !navDropdownRef.current.contains(e.target)) {
        setNavDropdownOpen(false);
      }
    };
    if (navDropdownOpen) document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [navDropdownOpen]);

  // Smooth-scroll to anchor sections
  const scrollTo = (id) => {
    setMobileMenuOpen(false);
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const ctaBtn = isDark ? 'btn-teal' : 'btn-orange';
  const textPrimary = isDark ? 'text-white' : 'text-slate-900';
  const textSecondary = isDark ? 'text-slate-400' : 'text-slate-600';
  const textMuted = isDark ? 'text-slate-500' : 'text-slate-400';
  const bgWrapper = isDark
    ? { background: 'radial-gradient(ellipse at top, #0a1628 0%, #020408 70%)' }
    : { background: 'linear-gradient(135deg, #fff7ed 0%, #f0fdf4 50%, #f0fdfa 100%)' };

  return (
    <div
      className="min-h-screen"
      data-theme={isDark ? 'dark' : 'light'}
      style={bgWrapper}
    >
      {isDark && <StarField count={100} />}

      {/* Light mode soft blobs */}
      {!isDark && (
        <>
          <div className="fixed top-0 right-0 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.12) 0%, transparent 70%)', transform: 'translate(30%, -30%)' }} />
          <div className="fixed bottom-0 left-0 w-96 h-96 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(249,115,22,0.08) 0%, transparent 70%)', transform: 'translate(-30%, 30%)' }} />
        </>
      )}

      {/* Break fullscreen overlay */}
      <BreakScreen
        isOnBreak={isOnBreak}
        breakComplete={breakComplete}
        minutes={minutes}
        seconds={seconds}
        progress={progress}
        depositAmount={depositAmount}
        yieldEarned={yieldEarned}
        txSignature={lastTxSig}
        onCancel={handleCancelBreak}
        onComplete={handleBreakComplete}
        onExtend={extendBreak}
        vaultApy={vaultApy}
        durationSeconds={durationSeconds}
      />

      {/* Break modal */}
      <BreakModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        onStart={handleStartBreak}
        stressLevel={stressLevel}
        walletAddress={walletAddress}
        burnoutScore={stressScore}
      />

      {/* Critical fatigue red alert overlay — tier 3 burnout */}
      <CriticalFatigueAlert
        visible={criticalAlertVisible}
        onLockFunds={() => setModalOpen(true)}
        onDismiss={() => setCriticalAlertVisible(false)}
      />

      <div className="relative z-10 max-w-6xl mx-auto px-4 py-8">

        {/* ── Top nav — 3-column grid: logo | centered menu | right controls ── */}
        <motion.header
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="grid items-center mb-6"
          style={{ gridTemplateColumns: '1fr auto 1fr' }}
        >
          {/* ── Col 1: Logo (left-aligned) ── */}
          <div className="flex items-center gap-3 justify-self-start">
            <div className="w-10 h-10 rounded-2xl flex items-center justify-center animate-pulse-teal" style={{ background: 'linear-gradient(135deg, rgba(20,184,166,0.3), rgba(13,148,136,0.3))', border: '1px solid rgba(20,184,166,0.4)' }}>
              <Eye size={20} className="text-teal-300" />
            </div>
            <div>
              <span
                className={`text-base font-bold tracking-tight font-cyber ${textPrimary} select-none`}
                onClick={() => {
                  setActiveTab('ai');
                  // Small delay so HippoVisionPanel mounts before the event fires
                  setTimeout(() => window.dispatchEvent(new CustomEvent('visionyield:demoSpike')), 150);
                }}
                style={{ cursor: 'default' }}
              >VisionYield</span>
              <span className="ml-2 text-xs px-2 py-0.5 rounded-full font-medium hidden sm:inline" style={{ background: 'rgba(20,184,166,0.15)', color: '#2dd4bf', border: '1px solid rgba(20,184,166,0.3)' }}>
                by HippoVision AI
              </span>
            </div>
          </div>

          {/* ── Col 2: Centered nav dropdown — dead-center of screen ── */}
          <div className="relative justify-self-center" ref={navDropdownRef}>
            <button
              onClick={() => setNavDropdownOpen(p => !p)}
              className="nav-menu-btn flex items-center justify-center w-9 h-9 rounded-xl transition-all duration-200"
              style={{
                background: isDark
                  ? 'linear-gradient(135deg, rgba(20,184,166,0.12), rgba(13,148,136,0.08))'
                  : 'linear-gradient(135deg, rgba(20,184,166,0.1), rgba(13,148,136,0.06))',
                border: '1px solid rgba(20,184,166,0.35)',
                color: '#2dd4bf',
                boxShadow: '0 0 8px rgba(0,255,200,0.1)',
              }}
              title="Navigation"
            >
              <Menu size={16} />
            </button>
            {navDropdownOpen && (
              <div
                className="absolute left-1/2 -translate-x-1/2 mt-2 w-48 rounded-xl overflow-hidden z-50 py-1"
                style={{
                  background: isDark ? 'rgba(10,22,40,0.97)' : 'rgba(255,255,255,0.97)',
                  border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.1)',
                  backdropFilter: 'blur(20px)',
                  boxShadow: '0 8px 32px rgba(0,0,0,0.4)',
                }}
              >
                {[
                  { label: 'How It Works', id: 'section-how-it-works', action: 'scroll' },
                  { label: 'Security', id: 'section-security', action: 'scroll' },
                  { label: 'Live Radar', id: 'radar', action: 'tab' },
                  { label: 'HippoVision AI', id: 'ai', action: 'tab' },
                  { label: 'Session History', id: 'history', action: 'tab' },
                ].map(({ label, id, action }) => (
                  <button
                    key={id}
                    onClick={() => {
                      setNavDropdownOpen(false);
                      if (action === 'tab') {
                        setActiveTab(id);
                        scrollTo('section-dashboard');
                      } else {
                        scrollTo(id);
                      }
                    }}
                    className={`w-full text-left px-4 py-2.5 text-xs font-medium ${textSecondary} hover:text-teal-400 hover:bg-white/5 transition-colors flex items-center gap-2`}
                  >
                    <span className="text-teal-500 opacity-60">↳</span>
                    {label}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ── Col 3: Right controls (stress badge, theme, wallet) ── */}
          <div className="flex items-center gap-2 sm:gap-3 justify-self-end">
            {/* 3-color stress badge */}
            <div className="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full" style={{
              background: stressLevel === 'high' ? 'rgba(239,68,68,0.1)' : stressLevel === 'medium' ? 'rgba(249,115,22,0.1)' : 'rgba(20,184,166,0.1)',
              border: `1px solid ${stressLevel === 'high' ? 'rgba(239,68,68,0.25)' : stressLevel === 'medium' ? 'rgba(249,115,22,0.25)' : 'rgba(20,184,166,0.25)'}`,
            }}>
              <div className={`w-1.5 h-1.5 rounded-full ${stressLevel === 'high' ? 'bg-red-400 animate-pulse' : stressLevel === 'medium' ? 'bg-orange-400' : 'bg-teal-400'}`} />
              <span className="text-xs font-medium" style={{ color: stressLevel === 'high' ? '#f87171' : stressLevel === 'medium' ? '#fb923c' : '#2dd4bf' }}>
                Stress: {stressScore.toFixed(1)}
              </span>
            </div>

            <WalletMultiButton />
          </div>
        </motion.header>

        {/* ── Solana-only chain banner ── */}
        {!chainBannerDismissed && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-5 flex items-center justify-between gap-3 px-4 py-2.5 rounded-xl text-xs"
            style={{
              background: 'rgba(20,184,166,0.07)',
              border: '1px solid rgba(20,184,166,0.2)',
            }}
          >
            <div className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full bg-teal-400 flex-shrink-0" />
              <span className={textMuted}>
                VisionYield runs exclusively on <span className="text-teal-400 font-semibold">Solana mainnet</span>.
                Use a Solana-compatible wallet (Phantom, Solflare) with USDC to get started.
              </span>
            </div>
            <button
              onClick={() => setChainBannerDismissed(true)}
              className="flex-shrink-0 text-slate-600 hover:text-slate-400 transition-colors"
            >
              <X size={13} />
            </button>
          </motion.div>
        )}

        {/* ── Centered Hero Headline ── */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.08 }}
          className="text-center mb-10 pt-4 pb-2"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-5" style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.25)' }}>
            <Sparkles size={13} className="text-teal-400" />
            <span className="text-xs font-semibold text-teal-400 tracking-widest uppercase">DeFi Burnout Protection</span>
          </div>

          {/* Hero — gradient text rendered via GradientText helper (no bg-box artifact) */}
          <h1 className={`font-cyber text-4xl sm:text-5xl lg:text-6xl font-black leading-tight mb-4 ${textPrimary}`}>
            <GradientText from="#14b8a6" to="#2dd4bf">Rest.</GradientText>{' '}
            Recover.{' '}
            <GradientText from={isDark ? '#a78bfa' : '#f97316'} to={isDark ? '#7c3aed' : '#ea580c'}>Earn.</GradientText>
          </h1>

          <p className={`text-lg max-w-2xl mx-auto leading-relaxed ${textSecondary}`}>
            The only trading dashboard that gets smarter as your stress peaks. Built for traders who know they are their own worst enemy.
          </p>
          <p className={`text-base max-w-2xl mx-auto leading-relaxed mt-2 ${textMuted}`}>
            VisionYield's algorithm monitors your on-chain behavior in real time — when burnout indicators flash red, it nudges you to lock your capital in Kamino and earn yield while you recover. Non-custodial. Audited. Alerts included. Built to protect your portfolio from yourself.
          </p>

          {!connected && (
            <div className="mt-6 flex justify-center">
              <WalletMultiButton />
            </div>
          )}
          {connected && !isOnBreak && (
            <div className="mt-6">
              <button
                className={`${ctaBtn} flex items-center gap-2 mx-auto text-sm px-8 py-3 animate-pulse-teal`}
                onClick={() => setModalOpen(true)}
              >
                <Leaf size={16} />
                Start Recovery Break
              </button>
            </div>
          )}
        </motion.section>

        {/* ── How it Works — glassmorphism cards ── */}
        <motion.section
          id="section-how-it-works"
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
          className="mb-6"
        >
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {HOW_IT_WORKS.map(({ step, icon: Icon, title, desc, color, accentGlow }) => (
              <motion.div
                key={step}
                whileHover={{ y: -3, transition: { duration: 0.18 } }}
                className="relative overflow-hidden rounded-2xl p-5 group card-hover-glow"
                style={{
                  background: isDark
                    ? `linear-gradient(145deg, rgba(255,255,255,0.045) 0%, rgba(255,255,255,0.02) 100%)`
                    : `linear-gradient(145deg, rgba(255,255,255,0.95) 0%, rgba(255,255,255,0.82) 100%)`,
                  border: `1px solid ${color}28`,
                  backdropFilter: 'blur(18px)',
                  WebkitBackdropFilter: 'blur(18px)',
                  boxShadow: `0 8px 32px rgba(0,0,0,0.28), 0 0 40px ${accentGlow}, inset 0 1px 0 ${color}18`,
                }}
              >
                {/* Top shimmer line */}
                <div className="absolute top-0 left-0 right-0 h-px" style={{ background: `linear-gradient(90deg, transparent 0%, ${color}80 50%, transparent 100%)` }} />
                {/* Corner glow blob */}
                <div className="absolute -top-6 -right-6 w-20 h-20 rounded-full pointer-events-none" style={{ background: `radial-gradient(circle, ${accentGlow} 0%, transparent 70%)` }} />

                <div className="relative z-10 flex items-start gap-4">
                  <div className="flex-shrink-0">
                    <div
                      className="w-11 h-11 rounded-xl flex items-center justify-center"
                      style={{
                        background: `${color}18`,
                        border: `1px solid ${color}40`,
                        boxShadow: `0 0 16px ${color}30`,
                      }}
                    >
                      <Icon size={19} style={{ color }} />
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="text-xs font-black font-cyber" style={{ color, opacity: 0.55 }}>{step}</span>
                      <h4 className={`text-sm font-bold ${textPrimary}`}>{title}</h4>
                    </div>
                    <p className={`text-xs leading-relaxed ${textMuted}`}>{desc}</p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.section>

        {/* ── Security & Trust Badge ── */}
        <motion.section
          id="section-security"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.26 }}
          className="mb-10"
        >
          <div
            className="rounded-2xl overflow-hidden relative"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(20,184,166,0.07) 0%, rgba(167,139,250,0.05) 100%)'
                : 'linear-gradient(135deg, rgba(20,184,166,0.06) 0%, rgba(167,139,250,0.04) 100%)',
              border: '1px solid rgba(20,184,166,0.22)',
              boxShadow: '0 0 60px rgba(20,184,166,0.08)',
            }}
          >
            {/* Header bar */}
            <div
              className="px-5 py-3.5 flex items-center gap-3"
              style={{ borderBottom: '1px solid rgba(20,184,166,0.14)', background: 'rgba(20,184,166,0.06)' }}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: 'rgba(20,184,166,0.2)', border: '1px solid rgba(20,184,166,0.4)' }}
              >
                <ShieldCheck size={14} className="text-teal-400" />
              </div>
              <div className="flex-1">
                <span className="text-xs font-bold text-teal-400 uppercase tracking-widest">Security &amp; Trust</span>
              </div>
              <div
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(34,197,94,0.12)', border: '1px solid rgba(34,197,94,0.3)' }}
              >
                <div className="w-1.5 h-1.5 rounded-full bg-green-400 animate-pulse" />
                <span className="text-xs font-semibold text-green-400">Non-Custodial</span>
              </div>
            </div>

            {/* Main trust statement */}
            <div className="px-5 pt-4 pb-2">
              <p className={`text-sm leading-relaxed ${textSecondary}`}>
                <span className="font-semibold text-white">VisionYield is entirely non-custodial.</span>{' '}
                We never hold your money and cannot lock it against your will. You voluntarily deposit your funds into{' '}
                <span className="text-teal-400 font-medium">Kamino's audited smart contracts</span> based on our AI's burnout prediction.
                You are using DeFi to solve human psychology.
              </p>
            </div>

            {/* Three trust pillars */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-0 divide-y sm:divide-y-0 sm:divide-x" style={{ borderTop: '1px solid rgba(255,255,255,0.06)', '--tw-divide-opacity': 0.06, borderColor: 'rgba(255,255,255,0.06)' }}>
              {TRUST_ITEMS.map(({ icon: Icon, title, desc, color }) => (
                <div key={title} className="px-5 py-4 flex items-start gap-3 card-hover-glow rounded-xl">
                  <div
                    className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5"
                    style={{ background: `${color}14`, border: `1px solid ${color}30` }}
                  >
                    <Icon size={14} style={{ color }} />
                  </div>
                  <div>
                    <p className="text-xs font-semibold text-white mb-0.5">{title}</p>
                    <p className={`text-xs leading-relaxed ${textMuted}`}>{desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </motion.section>

        {/* ── Connected CTA banner ── */}
        {connected && !isOnBreak && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.22 }}
            className="mb-8 p-5 rounded-2xl relative overflow-hidden cursor-pointer group"
            style={{ background: 'linear-gradient(135deg, rgba(20,184,166,0.12) 0%, rgba(13,148,136,0.08) 100%)', border: '1px solid rgba(20,184,166,0.25)' }}
            onClick={() => setModalOpen(true)}
          >
            <div className="absolute -right-8 -top-8 w-40 h-40 rounded-full pointer-events-none" style={{ background: 'radial-gradient(circle, rgba(20,184,166,0.1) 0%, transparent 70%)' }} />
            <div className="relative flex items-center justify-between flex-wrap gap-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <Sparkles size={14} className="text-teal-400" />
                  <span className="text-teal-400 font-semibold text-xs uppercase tracking-wider">Wallet connected</span>
                </div>
                <h2 className={`text-base font-bold ${textPrimary}`}>Ready for Your Recovery Break</h2>
              </div>
              <button
                className={`${ctaBtn} flex items-center gap-2 whitespace-nowrap text-sm px-5 py-2.5`}
                onClick={(e) => { e.stopPropagation(); setModalOpen(true); }}
              >
                <Leaf size={14} />
                Begin Break
              </button>
            </div>
          </motion.div>
        )}

        {/* ── Trust Badge Strip ── */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.28 }}
          className="mb-5 flex flex-wrap items-center justify-center gap-3 sm:gap-6"
        >
          {[
            {
              icon: Lock,
              label: 'Non-Custodial',
              sub: 'Your keys, always',
              color: '#14b8a6',
              bg: 'rgba(20,184,166,0.07)',
              border: 'rgba(20,184,166,0.22)',
            },
            {
              icon: Zap,
              label: 'Powered by Birdeye + Kamino',
              sub: 'Live data · Audited vaults',
              color: '#a78bfa',
              bg: 'rgba(167,139,250,0.07)',
              border: 'rgba(167,139,250,0.22)',
            },
            {
              icon: ShieldCheck,
              label: 'Smart Alerts',
              sub: '3-tier burnout protection',
              color: '#34d399',
              bg: 'rgba(52,211,153,0.07)',
              border: 'rgba(52,211,153,0.22)',
            },
          ].map(({ icon: Icon, label, sub, color, bg, border }) => (
            <div
              key={label}
              className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl card-hover-glow"
              style={{
                background: bg,
                border: `1px solid ${border}`,
                backdropFilter: 'blur(12px)',
              }}
            >
              <div
                className="w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: `${color}18`, border: `1px solid ${color}35` }}
              >
                <Icon size={12} style={{ color }} />
              </div>
              <div className="leading-tight">
                <div className="text-xs font-bold" style={{ color }}>{label}</div>
                <div className="text-xs text-slate-500">{sub}</div>
              </div>
            </div>
          ))}
        </motion.div>

        {/* ── Tab navigation ── */}
        <div id="section-dashboard" className="scroll-mt-4">
          <NavTabs active={activeTab} onChange={setActiveTab} isDark={isDark} />
        </div>

        {/* ── Tab content ── */}
        {activeTab === 'radar' && (
          <motion.div
            key="radar"
            variants={CONTAINER}
            initial="hidden"
            animate="visible"
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            {/* Left — stress widget + feature cards */}
            <div className="lg:col-span-2 space-y-6">
              <motion.div variants={ITEM}>
                <MarketStressWidget onStressDetected={() => setModalOpen(true)} />
              </motion.div>

              <motion.div variants={ITEM} className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {[
                  { icon: BarChart2, title: 'Live Stress Tracking', desc: 'Jupiter-powered real-time volatility index across Solana tokens', color: '#a78bfa' },
                  { icon: Leaf,      title: 'Kamino Yield',         desc: 'USDC deposited into Kamino Prime vault earns ~4% APY while you rest', color: '#14b8a6' },
                  { icon: ShieldCheck, title: 'Self-Custody',       desc: 'Your funds remain in your control — withdraw any time after break', color: '#34d399' },
                ].map(({ icon: Icon, title, desc, color }) => (
                  <div key={title} className="glass-card p-4 card-hover-glow">
                    <div className="w-8 h-8 rounded-xl flex items-center justify-center mb-3" style={{ background: `${color}15`, border: `1px solid ${color}30` }}>
                      <Icon size={15} style={{ color }} />
                    </div>
                    <h4 className={`text-sm font-semibold mb-1 ${textPrimary}`}>{title}</h4>
                    <p className={`text-xs leading-relaxed ${textMuted}`}>{desc}</p>
                  </div>
                ))}
              </motion.div>
            </div>

            {/* Right — wallet + vault info */}
            <div className="space-y-5">
              <motion.div variants={ITEM}>
                <WalletPanel />
              </motion.div>

              <motion.div variants={ITEM}>
                <div className="glass-card p-5">
                  <div className={`text-xs font-medium uppercase tracking-widest mb-4 ${textMuted}`}>Active Vault Strategy</div>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 rounded-xl overflow-hidden flex-shrink-0" style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.2)' }}>
                      <img src="https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v/logo.png" alt="USDC" className="w-full h-full object-cover" />
                    </div>
                    <div>
                      <div className={`font-semibold text-sm ${textPrimary}`}>Kamino USDC Prime</div>
                      <div className={`text-xs ${textMuted}`}>Optimized yield vault</div>
                    </div>
                  </div>
                  <div className="space-y-2">
                    {[
                      { label: 'Current APY', value: '~4.2%', highlight: true },
                      { label: 'Protocol',    value: 'Kamino Finance' },
                      { label: 'Asset',       value: 'USDC' },
                      { label: 'Risk',        value: 'Low' },
                    ].map(({ label, value, highlight }) => (
                      <div key={label} className="flex justify-between text-sm">
                        <span className={textMuted}>{label}</span>
                        <span className={highlight ? 'text-teal-400 font-semibold' : textPrimary}>{value}</span>
                      </div>
                    ))}
                  </div>
                  <button
                    onClick={() => setActiveTab('ai')}
                    className="mt-4 w-full text-xs text-center py-2 rounded-xl transition-colors"
                    style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.2)', color: '#a78bfa' }}
                  >
                    Open VisionYield AI vault router →
                  </button>
                </div>
              </motion.div>

              {/* Wallet CTA removed — hero + full-width CTA cover this */}
            </div>
          </motion.div>
        )}

        {activeTab === 'ai' && (
          <motion.div
            key="ai"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
          >
            <HippoVisionPanel />
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3 }}
            className="grid grid-cols-1 lg:grid-cols-3 gap-6"
          >
            <div className="lg:col-span-2">
              <BreakHistory sessions={sessions} stats={stats} loading={statsLoading} />
            </div>
            <div>
              <WalletPanel />
            </div>
          </motion.div>
        )}

        {/* ── Full-width CTA ── */}
        {!isOnBreak && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.35 }}
            className="mt-12 rounded-2xl overflow-hidden relative"
            style={{
              background: isDark
                ? 'linear-gradient(135deg, rgba(20,184,166,0.12) 0%, rgba(13,148,136,0.06) 50%, rgba(167,139,250,0.07) 100%)'
                : 'linear-gradient(135deg, rgba(20,184,166,0.08) 0%, rgba(167,139,250,0.05) 100%)',
              border: '1px solid rgba(20,184,166,0.2)',
            }}
          >
            <div className="absolute inset-0 pointer-events-none" style={{ background: 'radial-gradient(ellipse at 70% 50%, rgba(20,184,166,0.08) 0%, transparent 60%)' }} />
            <div className="relative px-6 py-8 sm:py-10 text-center">
              <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full mb-4" style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.25)' }}>
                <Leaf size={12} className="text-teal-400" />
                <span className="text-xs font-semibold text-teal-400 tracking-widest uppercase">Ready when you are</span>
              </div>

              {/* Pitch quote */}
              <div
                className="max-w-lg mx-auto mb-6 pl-4 text-left"
                style={{
                  borderLeft: '2px solid rgba(20,184,166,0.4)',
                }}
              >
                <p className={`text-sm italic leading-relaxed ${textSecondary}`} style={{ opacity: 0.8 }}>
                  Other yield apps ask you to deposit to earn.{' '}
                  VisionYield asks you to deposit to stop yourself from{' '}
                  <span className="text-teal-400 font-medium">losing</span>.{' '}
                  The yield is the bonus — the real return is the{' '}
                  <span className="text-teal-400 font-medium">bad trade</span> you didn't make.
                </p>
              </div>

              <h2 className={`text-2xl sm:text-3xl font-black font-cyber mb-3 ${textPrimary}`}>
                Your Next Break Is Your{' '}
                <GradientText from="#14b8a6" to="#2dd4bf">Edge.</GradientText>
              </h2>
              <p className={`text-sm max-w-lg mx-auto mb-6 leading-relaxed ${textSecondary}`}>
                While other traders burn out at the screen, you earn yield on your recovery. One break at a time.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {!connected && <WalletMultiButton />}
                {connected && !isOnBreak && (
                  <button
                    className={`${ctaBtn} flex items-center gap-2 text-sm px-8 py-3`}
                    onClick={() => setModalOpen(true)}
                  >
                    <Leaf size={16} />
                    Start Recovery Break
                  </button>
                )}
                <button
                  className="text-xs font-medium px-5 py-3 rounded-xl transition-colors"
                  style={{
                    background: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.04)',
                    border: isDark ? '1px solid rgba(255,255,255,0.1)' : '1px solid rgba(0,0,0,0.08)',
                    color: isDark ? '#94a3b8' : '#64748b',
                  }}
                  onClick={() => scrollTo('section-how-it-works')}
                >
                  Learn how it works
                </button>
              </div>
            </div>
          </motion.div>
        )}

        {/* Footer */}
        <footer className={`mt-10 text-center text-xs pb-6 space-y-1.5 ${textMuted}`}>
          <p className="font-medium">
            VisionYield by HippoVision AI · Powered by{' '}
            <span className="text-teal-500">Kamino Finance</span>{' · '}
            <span style={{ color: '#a78bfa' }}>Birdeye</span>{' · '}
            <span className="text-blue-400">Quicknode</span>{' · '}
            <span className="text-slate-400">Solana Network only</span>
          </p>
          <p>Non-custodial · Your keys, always · Built for traders who value their mental health</p>
        </footer>
      </div>
    </div>
  );
}
