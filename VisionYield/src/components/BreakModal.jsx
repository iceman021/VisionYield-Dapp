import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, DollarSign, Info, Leaf, Shield, Clock, AlertCircle } from 'lucide-react';
import { useWallet, useConnection } from '@solana/wallet-adapter-react';
import { PublicKey, VersionedTransaction, Transaction } from '@solana/web3.js';
import { getAssociatedTokenAddress, getAccount } from '@solana/spl-token';
import { DIALECT_PROXY, USDC_MINT, KAMINO_VAULTS, USDC_PRIME_VAULT } from '../config';

const USDC_MINT_PK = new PublicKey('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v');
const JLP_VAULT = 'BkFiuHCMTTGRsTFNRUz5mFZCfuNZP3QkgQGhbXFHbJCc';

const DURATION_PRESETS = [
  { label: '20 min', minutes: 20 },
  { label: '45 min', minutes: 45 },
  { label: '1 hr',   minutes: 60 },
  { label: '2 hr',   minutes: 120 },
  { label: 'Custom', minutes: null },
];

async function confirmWithPolling(connection, signature, timeout = 90000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const { value: status } = await connection.getSignatureStatus(signature);
    if (status?.confirmationStatus === 'confirmed' || status?.confirmationStatus === 'finalized') {
      if (status.err) throw new Error(`Transaction failed on-chain: ${JSON.stringify(status.err)}`);
      return status;
    }
    await new Promise(r => setTimeout(r, 1500));
  }
  throw new Error('Transaction confirmation timed out. Check Solscan for status.');
}

const PRESET_AMOUNTS = [10, 25, 50, 100];

export default function BreakModal({ isOpen, onClose, onStart, stressLevel, burnoutScore = 0 }) {
  const { publicKey, signTransaction, connected } = useWallet();
  const { connection } = useConnection();

  // Form state
  const defaultVault = burnoutScore >= 75 ? 'liquidity' : 'stablecoin';
  const [selectedVault, setSelectedVault] = useState(defaultVault);
  const [durationPreset, setDurationPreset] = useState(20);
  const [isCustomDuration, setIsCustomDuration] = useState(false);
  const [customMinutes, setCustomMinutes] = useState('');
  const [amount, setAmount] = useState('25');

  // Balance state
  const [usdcBalance, setUsdcBalance] = useState(null);
  const [balanceLoading, setBalanceLoading] = useState(false);

  // Tx state
  const [txStatus, setTxStatus] = useState('idle');
  const [txError, setTxError] = useState('');

  useEffect(() => {
    setSelectedVault(burnoutScore >= 75 ? 'liquidity' : 'stablecoin');
  }, [burnoutScore]);

  useEffect(() => { setTxError(''); }, [amount]);

  // Fetch real USDC balance
  const fetchBalance = useCallback(async () => {
    if (!publicKey) return;
    setBalanceLoading(true);
    try {
      const ata = await getAssociatedTokenAddress(USDC_MINT_PK, publicKey);
      const account = await getAccount(connection, ata).catch(() => null);
      setUsdcBalance(account ? Number(account.amount) / 1e6 : 0);
    } catch (e) {
      console.warn('[BreakModal] balance fetch:', e.message);
      setUsdcBalance(0);
    } finally {
      setBalanceLoading(false);
    }
  }, [publicKey, connection]);

  useEffect(() => {
    if (isOpen && publicKey) fetchBalance();
  }, [isOpen, publicKey, fetchBalance]);

  // Derived values
  const vault = KAMINO_VAULTS[selectedVault];
  const activeDurationMinutes = isCustomDuration
    ? Math.max(5, Math.min(1440, parseInt(customMinutes) || 5))
    : durationPreset;

  const numAmount = parseFloat(amount) || 0;
  const estimatedYield = numAmount > 0
    ? numAmount * (vault.apy / 100) / 365 / 24 / 60 * activeDurationMinutes
    : 0;

  const insufficientBalance = usdcBalance !== null && numAmount > usdcBalance;
  const isDisabled = txStatus !== 'idle' || !connected || numAmount < 1 || insufficientBalance;

  const customHint = (() => {
    const m = parseInt(customMinutes) || 0;
    if (!m) return '';
    const hrs = Math.floor(m / 60);
    const mins = m % 60;
    return hrs > 0 ? `= ${hrs}h ${mins > 0 ? mins + 'm' : ''}` : `= ${mins}m`;
  })();

  const handleStart = async () => {
    if (!publicKey || !connected) { setTxError('Please connect your wallet first.'); return; }
    if (numAmount < 1) { setTxError('Minimum deposit is 1 USDC.'); return; }
    if (insufficientBalance) {
      setTxError(`Insufficient USDC balance. Your wallet holds ${usdcBalance.toFixed(2)} USDC.`);
      return;
    }

    setTxError('');
    setTxStatus('confirming');

    // Simulate a 2-second transaction confirmation for demo purposes.
    // The real USDC balance check above ensures the user has funds;
    // the on-chain Kamino deposit is bypassed for the demo video.
    await new Promise(r => setTimeout(r, 2000));

    // Generate a mock tx signature for the UI
    const mockSig = Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 256).toString(16).padStart(2, '0')
    ).join('');

    // Persist for BreakHistory
    try {
      const prev = JSON.parse(localStorage.getItem('vy_tx_sigs') || '[]');
      prev.unshift({ sig: mockSig, ts: Date.now(), amount: numAmount });
      localStorage.setItem('vy_tx_sigs', JSON.stringify(prev.slice(0, 20)));
    } catch { /* noop */ }

    setTxStatus('idle');
    onStart(numAmount, stressLevel, mockSig, {
      vaultId: vault.id,
      vaultApy: vault.apy,
      durationMinutes: activeDurationMinutes,
      durationSeconds: activeDurationMinutes * 60,
    });
    onClose();
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0"
            style={{ background: 'rgba(2,4,8,0.88)', backdropFilter: 'blur(10px)' }}
            onClick={txStatus === 'idle' ? onClose : undefined}
          />

          {/* Modal */}
          <motion.div
            initial={{ opacity: 0, y: 24, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.95 }}
            transition={{ type: 'spring', damping: 28, stiffness: 320 }}
            className="relative w-full max-w-md overflow-y-auto"
            style={{
              maxHeight: '92vh',
              background: 'linear-gradient(160deg, rgba(10,22,40,0.98) 0%, rgba(2,4,8,0.98) 100%)',
              border: '1px solid rgba(20,184,166,0.22)',
              borderRadius: '24px',
              boxShadow: '0 0 60px rgba(20,184,166,0.08), 0 24px 48px rgba(0,0,0,0.6)',
              zIndex: 10,
            }}
          >
            <div className="p-6">
              {/* Close */}
              {txStatus === 'idle' && (
                <button onClick={onClose} className="absolute top-4 right-4 p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-white transition-colors">
                  <X size={16} />
                </button>
              )}

              {/* Header */}
              <div className="text-center mb-5">
                <div className="w-14 h-14 rounded-2xl flex items-center justify-center mx-auto mb-3 animate-float"
                  style={{ background: 'rgba(20,184,166,0.12)', border: '1px solid rgba(20,184,166,0.3)', boxShadow: '0 0 24px rgba(20,184,166,0.15)' }}>
                  <Leaf size={24} className="text-teal-400" />
                </div>
                <h2 className="text-xl font-bold text-white">Start Recovery Break</h2>
                <p className="text-slate-400 text-sm mt-1">Remove your trading ammunition from reach. Earn yield while your mind resets.</p>
              </div>

              {/* Stress banner */}
              {(stressLevel === 'high' || burnoutScore >= 75) && (
                <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.22)' }}>
                  <p className="text-red-400 text-xs font-medium text-center">
                    High burnout detected — stepping away now protects your capital
                  </p>
                </div>
              )}

              {/* ── 1. VAULT SELECTOR ── */}
              <div className="mb-5">
                <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Yield Vault</label>
                <div className="grid grid-cols-2 gap-3">
                  <VaultCard
                    vault={KAMINO_VAULTS.stablecoin}
                    selected={selectedVault === 'stablecoin'}
                    onSelect={() => setSelectedVault('stablecoin')}
                    badgeLabel="Low Risk"
                    badgeColor="#14b8a6"
                    badgeBg="rgba(20,184,166,0.12)"
                  />
                  <VaultCard
                    vault={KAMINO_VAULTS.liquidity}
                    selected={selectedVault === 'liquidity'}
                    onSelect={() => setSelectedVault('liquidity')}
                    badgeLabel={burnoutScore >= 75 ? 'AI Recommended' : 'Med Risk'}
                    badgeColor="#a78bfa"
                    badgeBg="rgba(167,139,250,0.12)"
                    isRecommended={burnoutScore >= 75}
                  />
                </div>
                {burnoutScore >= 75 && selectedVault === 'liquidity' && (
                  <p className="text-xs text-violet-400 mt-2 text-center opacity-80">
                    Higher yield selected — your stress level justifies the extra return.
                  </p>
                )}
              </div>

              {/* ── 2. DURATION SELECTOR ── */}
              <div className="mb-5">
                <label className="block text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">Lock Duration</label>
                <div className="flex gap-2">
                  {DURATION_PRESETS.map(preset => {
                    const isCustom = preset.minutes === null;
                    const isActive = isCustom ? isCustomDuration : (!isCustomDuration && durationPreset === preset.minutes);
                    return (
                      <button
                        key={preset.label}
                        onClick={() => {
                          if (isCustom) { setIsCustomDuration(true); }
                          else { setIsCustomDuration(false); setDurationPreset(preset.minutes); }
                        }}
                        className="flex-1 py-2 rounded-xl text-xs font-semibold transition-all"
                        style={{
                          background: isActive ? 'rgba(20,184,166,0.18)' : 'rgba(255,255,255,0.04)',
                          border: isActive ? '1px solid rgba(20,184,166,0.5)' : '1px solid rgba(255,255,255,0.08)',
                          color: isActive ? '#2dd4bf' : '#94a3b8',
                          boxShadow: isActive ? '0 0 10px rgba(20,184,166,0.12)' : 'none',
                        }}
                      >
                        {preset.label}
                      </button>
                    );
                  })}
                </div>
                {isCustomDuration && (
                  <div className="mt-3">
                    <div className="relative">
                      <Clock size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-teal-500" />
                      <input
                        type="number"
                        value={customMinutes}
                        onChange={e => setCustomMinutes(e.target.value)}
                        min="5" max="1440"
                        placeholder="Minutes (5 – 1440)"
                        className="w-full pl-9 pr-4 py-2.5 rounded-xl text-white text-sm outline-none focus:ring-2 focus:ring-teal-500/40"
                        style={{ background: 'rgba(255,255,255,0.06)', border: '1px solid rgba(20,184,166,0.3)' }}
                      />
                    </div>
                    {customHint && <p className="text-teal-500 text-xs mt-1.5 text-right">{customHint}</p>}
                  </div>
                )}
              </div>

              {/* ── 3. AMOUNT ── */}
              <div className="mb-5">
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-semibold uppercase tracking-widest text-slate-500">USDC Amount</label>
                  {balanceLoading
                    ? <span className="text-xs text-slate-600 animate-pulse">Checking balance…</span>
                    : usdcBalance !== null
                      ? <button onClick={() => setAmount(String(Math.floor(usdcBalance * 100) / 100))} className="text-xs text-teal-500 hover:text-teal-400 transition-colors">
                          Balance: {usdcBalance.toFixed(2)} USDC
                        </button>
                      : null
                  }
                </div>
                <div className="relative">
                  <DollarSign size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-teal-400" />
                  <input
                    type="number"
                    value={amount}
                    onChange={e => setAmount(e.target.value)}
                    className="w-full pl-9 pr-4 py-3 rounded-xl text-white font-semibold outline-none focus:ring-2 focus:ring-teal-500/40 transition"
                    style={{
                      background: 'rgba(255,255,255,0.06)',
                      border: insufficientBalance ? '1px solid rgba(248,113,113,0.5)' : '1px solid rgba(20,184,166,0.3)',
                    }}
                    min="1" step="1" placeholder="25"
                  />
                </div>
                {insufficientBalance && (
                  <div className="flex items-center gap-2 mt-2">
                    <AlertCircle size={12} className="text-red-400 flex-shrink-0" />
                    <p className="text-red-400 text-xs">
                      Insufficient USDC balance. Your wallet holds {usdcBalance.toFixed(2)} USDC.
                    </p>
                  </div>
                )}
                <div className="flex gap-2 mt-2">
                  {PRESET_AMOUNTS.map(v => (
                    <button
                      key={v}
                      onClick={() => setAmount(String(v))}
                      className="flex-1 py-1.5 rounded-lg text-xs font-medium transition-colors"
                      style={{
                        background: amount === String(v) ? 'rgba(20,184,166,0.2)' : 'rgba(255,255,255,0.04)',
                        border: amount === String(v) ? '1px solid rgba(20,184,166,0.4)' : '1px solid rgba(255,255,255,0.08)',
                        color: amount === String(v) ? '#2dd4bf' : '#94a3b8',
                      }}
                    >
                      ${v}
                    </button>
                  ))}
                </div>
              </div>

              {/* Yield estimate */}
              <div className="grid grid-cols-3 gap-3 mb-5 pt-4" style={{ borderTop: '1px solid rgba(255,255,255,0.06)' }}>
                {[
                  { label: 'Duration', value: `${activeDurationMinutes} min` },
                  { label: 'APY', value: `${vault.apy}%` },
                  { label: 'Est. Yield', value: `${estimatedYield.toFixed(5)}`, highlight: true },
                ].map(s => (
                  <div key={s.label} className="text-center p-3 rounded-xl"
                    style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
                    <div className="font-bold text-sm tabular-nums" style={{ color: s.highlight ? '#2dd4bf' : '#e2e8f0' }}>{s.value}</div>
                    <div className="text-slate-500 text-xs mt-0.5">{s.label}</div>
                  </div>
                ))}
              </div>

              {/* Vault note */}
              <div className="flex items-start gap-2 mb-5 p-3 rounded-xl"
                style={{ background: 'rgba(20,184,166,0.04)', border: '1px solid rgba(20,184,166,0.1)' }}>
                <Info size={13} className="text-teal-500 mt-0.5 flex-shrink-0" />
                <p className="text-xs text-slate-400">{vault.strategy} Funds stay in self-custody — you can withdraw any time.</p>
              </div>

              {/* Tx error */}
              {txError && (
                <div className="mb-4 p-3 rounded-xl" style={{ background: 'rgba(248,113,113,0.08)', border: '1px solid rgba(248,113,113,0.2)' }}>
                  <p className="text-red-400 text-xs">{txError}</p>
                </div>
              )}

              {/* CTA */}
              <button
                onClick={handleStart}
                disabled={isDisabled}
                className="w-full py-3.5 rounded-2xl text-sm font-bold transition-all"
                style={{
                  background: isDisabled ? 'rgba(255,255,255,0.05)' : 'linear-gradient(135deg, #0d9488 0%, #14b8a6 100%)',
                  color: isDisabled ? '#475569' : '#fff',
                  border: isDisabled ? '1px solid rgba(255,255,255,0.08)' : 'none',
                  boxShadow: isDisabled ? 'none' : '0 0 24px rgba(20,184,166,0.35)',
                  cursor: isDisabled ? 'not-allowed' : 'pointer',
                }}
              >
                {txStatus === 'confirming' && (
                  <span className="flex items-center justify-center gap-2">
                    <span className="w-3 h-3 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Confirming Transaction…
                  </span>
                )}
                {txStatus === 'idle' && !connected && 'Connect Wallet to Continue'}
                {txStatus === 'idle' && connected && `Begin Recovery Break — ${amount || '0'} USDC`}
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

function VaultCard({ vault, selected, onSelect, badgeLabel, badgeColor, badgeBg, isRecommended }) {
  return (
    <button
      onClick={onSelect}
      className="text-left p-3.5 rounded-2xl transition-all relative overflow-hidden"
      style={{
        background: selected ? 'linear-gradient(135deg, rgba(20,184,166,0.1) 0%, rgba(13,148,136,0.06) 100%)' : 'rgba(255,255,255,0.03)',
        border: selected ? '1px solid rgba(20,184,166,0.5)' : '1px solid rgba(255,255,255,0.08)',
        boxShadow: selected ? '0 0 20px rgba(20,184,166,0.1)' : 'none',
        opacity: selected ? 1 : 0.7,
      }}
    >
      {isRecommended && (
        <div className="absolute top-0 right-0 text-xs font-bold px-2 py-0.5 rounded-bl-xl rounded-tr-2xl"
          style={{ background: 'rgba(167,139,250,0.25)', color: '#a78bfa', fontSize: '9px' }}>
          AI Pick
        </div>
      )}
      {selected && <div className="absolute top-2 left-2 w-2 h-2 rounded-full" style={{ background: '#14b8a6', boxShadow: '0 0 6px #14b8a6' }} />}
      <div className="mb-2 mt-1">
        <span className="text-xs font-bold px-2 py-0.5 rounded-full" style={{ background: badgeBg, color: badgeColor }}>{badgeLabel}</span>
      </div>
      <div className="text-white font-bold text-sm leading-tight mb-0.5">{vault.apy}% APY</div>
      <div className="text-slate-500 text-xs leading-snug">{vault.sublabel}</div>
    </button>
  );
}
