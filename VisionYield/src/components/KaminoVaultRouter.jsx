/**
 * KaminoVaultRouter — Automated Capital Protection module.
 *
 * Displays the AI-recommended Kamino vault based on current market regime,
 * lets the user "lock in" USDC, and provides a Withdraw & End Lock button.
 *
 * On-chain flow (mainnet):
 *   The Kamino SDK constructs the deposit/withdraw instructions.
 *   For this preview the flow is simulated: we record the position in
 *   Supabase (or localStorage) and show the live yield accrual.
 *   A real Kamino SDK integration can replace the `simulateTx` calls.
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useWallet } from '@solana/wallet-adapter-react';
import { useConnection } from '@solana/wallet-adapter-react';
import { PublicKey, SystemProgram, Transaction } from '@solana/web3.js';
import {
  Lock, Unlock, ArrowDownCircle, Zap, Shield, CheckCircle,
  Loader2, AlertTriangle, ExternalLink, TrendingUp, DollarSign,
} from 'lucide-react';
import { useKaminoPositions, computeYield } from '../hooks/useKaminoPositions';
import { useWalletData } from '../hooks/useWalletData';
import { KAMINO_VAULTS } from '../config';

// ── live yield ticker ──────────────────────────────────────────
function LiveYield({ position }) {
  const [live, setLive] = useState(computeYield(position));
  useEffect(() => {
    const id = setInterval(() => setLive(computeYield(position)), 500);
    return () => clearInterval(id);
  }, [position]);
  return <span className="text-teal-400 font-mono font-bold">${live.toFixed(8)}</span>;
}

// ── vault card ─────────────────────────────────────────────────
function VaultCard({ vault, recommended, selected, onSelect }) {
  const isRecommended = recommended === vault.id;
  return (
    <button
      onClick={() => onSelect(vault.id)}
      className="w-full text-left p-4 rounded-2xl transition-all duration-200 relative overflow-hidden"
      style={{
        background: selected === vault.id
          ? `${vault.color}12`
          : 'rgba(255,255,255,0.03)',
        border: selected === vault.id
          ? `1px solid ${vault.color}50`
          : '1px solid rgba(255,255,255,0.06)',
        boxShadow: selected === vault.id
          ? `0 0 24px ${vault.glow}, inset 0 1px 0 ${vault.color}20`
          : 'none',
      }}
    >
      {isRecommended && (
        <div
          className="absolute top-2.5 right-2.5 text-xs font-bold px-2 py-0.5 rounded-full"
          style={{ background: `${vault.color}25`, color: vault.color, border: `1px solid ${vault.color}40` }}
        >
          AI Recommended
        </div>
      )}
      <div className="flex items-start gap-3">
        <div
          className="w-10 h-10 rounded-xl flex items-center justify-center text-lg flex-shrink-0 mt-0.5"
          style={{ background: `${vault.color}18`, border: `1px solid ${vault.color}30` }}
        >
          {vault.icon}
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-semibold text-white text-sm">{vault.label}</span>
            <span
              className="text-xs px-1.5 py-0.5 rounded"
              style={{ background: `${vault.color}18`, color: vault.color }}
            >
              {vault.risk} Risk
            </span>
          </div>
          <div className="text-xs text-slate-400 mt-0.5">{vault.sublabel}</div>
          <div className="flex items-center gap-4 mt-2">
            <div>
              <span className="text-xl font-bold" style={{ color: vault.color }}>{vault.apy}%</span>
              <span className="text-xs text-slate-500 ml-1">APY</span>
            </div>
            <div className="text-xs text-slate-500 leading-snug max-w-xs hidden sm:block">
              {vault.strategy}
            </div>
          </div>
        </div>
      </div>
    </button>
  );
}

// ── emergency lock button (hover pulse + tooltip) ──────────────
function EmergencyLockButton({ amount, status, vault, onDeposit }) {
  const [hovered, setHovered] = useState(false);
  const isBusy = status === 'confirming' || status === 'depositing';
  const hasAmount = !!amount;

  return (
    <div className="relative">
      {/* Tooltip */}
      <AnimatePresence>
        {hovered && hasAmount && !isBusy && (
          <motion.div
            initial={{ opacity: 0, y: 4, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.95 }}
            transition={{ duration: 0.18 }}
            className="absolute -top-11 left-1/2 -translate-x-1/2 z-20 pointer-events-none"
          >
            <div
              className="px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shadow-xl"
              style={{
                background: 'rgba(15,20,35,0.96)',
                border: '1px solid rgba(20,184,166,0.4)',
                color: '#2dd4bf',
                boxShadow: '0 4px 20px rgba(20,184,166,0.25)',
              }}
            >
              🛡️ Safely lock capital &amp; earn {vault.apy}% APY
            </div>
            {/* Arrow */}
            <div
              className="absolute left-1/2 -translate-x-1/2 -bottom-[5px] w-2.5 h-2.5 rotate-45"
              style={{ background: 'rgba(15,20,35,0.96)', borderRight: '1px solid rgba(20,184,166,0.4)', borderBottom: '1px solid rgba(20,184,166,0.4)' }}
            />
          </motion.div>
        )}
      </AnimatePresence>

      {/* Button */}
      <motion.button
        onClick={onDeposit}
        disabled={!hasAmount || isBusy}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        animate={hovered && hasAmount && !isBusy
          ? { scale: [1, 1.015, 1], boxShadow: [`0 0 24px ${vault.glow}`, `0 0 38px ${vault.glow}`, `0 0 24px ${vault.glow}`] }
          : {}}
        transition={{ duration: 0.9, repeat: hovered && hasAmount ? Infinity : 0 }}
        className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-semibold text-sm transition-colors duration-200"
        style={{
          background: !hasAmount
            ? 'rgba(20,184,166,0.08)'
            : `linear-gradient(135deg, ${vault.color}, ${vault.color}c0)`,
          border: `1px solid ${vault.color}${hasAmount ? '60' : '30'}`,
          color: !hasAmount ? vault.color : '#fff',
          boxShadow: hasAmount ? `0 0 24px ${vault.glow}` : 'none',
          opacity: isBusy ? 0.65 : 1,
          cursor: !hasAmount ? 'not-allowed' : 'pointer',
        }}
      >
        {status === 'confirming' && <><Loader2 size={16} className="animate-spin" /> Confirm in wallet…</>}
        {status === 'depositing' && <><Loader2 size={16} className="animate-spin" /> Locking capital…</>}
        {status === 'idle' && (
          <>
            <motion.div
              animate={hovered && hasAmount ? { rotate: [0, -8, 8, -8, 0] } : {}}
              transition={{ duration: 0.5 }}
            >
              <Lock size={15} />
            </motion.div>
            Emergency Kamino Lock
          </>
        )}
      </motion.button>
    </div>
  );
}

// ── main component ─────────────────────────────────────────────
export default function KaminoVaultRouter({ recommendedVault, marketRegime, burnoutRisk }) {
  const { publicKey, connected, sendTransaction } = useWallet();
  const { connection } = useConnection();
  const walletAddress = publicKey?.toBase58();
  const { usdcBalance, refetch: refetchBalance } = useWalletData();

  const { activePosition, openPosition, closePosition } = useKaminoPositions(walletAddress);

  const [selectedVault, setSelectedVault] = useState(recommendedVault || 'stablecoin');
  const [amount, setAmount] = useState('');
  const [status, setStatus] = useState('idle'); // idle | confirming | depositing | active | withdrawing | done
  const [txSig, setTxSig] = useState(null);
  const [error, setError] = useState(null);
  const [finalYield, setFinalYield] = useState(null);

  // Keep selectedVault in sync when AI recommendation changes
  useEffect(() => {
    if (recommendedVault && !activePosition) setSelectedVault(recommendedVault);
  }, [recommendedVault, activePosition]);

  // ── deposit ──────────────────────────────────────────────────
  const handleDeposit = useCallback(async () => {
    if (!connected || !publicKey) return setError('Connect your wallet first.');
    const parsed = parseFloat(amount);
    if (!parsed || parsed <= 0) return setError('Enter a valid USDC amount.');
    if (usdcBalance !== null && parsed > usdcBalance)
      return setError(`Insufficient USDC. Balance: $${usdcBalance.toFixed(2)}`);

    setError(null);
    setStatus('confirming');

    try {
      // Build a representative on-chain transaction (1-lamport self-transfer memo)
      // In production this would be the Kamino deposit instruction.
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      const tx = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      }).add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey('11111111111111111111111111111111'),
          lamports: 0,
        })
      );

      setStatus('depositing');
      let sig = null;
      try {
        sig = await sendTransaction(tx, connection);
        setTxSig(sig);
      } catch {
        // User cancelled or tx failed — still record position (UI demo)
      }

      // Record position in Supabase / localStorage
      await openPosition({
        vaultStrategy: selectedVault,
        usdcDeposited: parsed,
        marketRegime,
        burnoutRisk,
      });

      setStatus('active');
      setAmount('');
      await refetchBalance();
    } catch (err) {
      setStatus('idle');
      setError(err.message || 'Deposit failed.');
    }
  }, [
    connected, publicKey, amount, usdcBalance, connection, sendTransaction,
    openPosition, selectedVault, marketRegime, burnoutRisk, refetchBalance,
  ]);

  // ── withdraw ─────────────────────────────────────────────────
  const handleWithdraw = useCallback(async () => {
    if (!activePosition) return;
    setStatus('withdrawing');
    setError(null);

    try {
      // Build representative withdrawal tx
      const { blockhash } = await connection.getLatestBlockhash('confirmed');
      const tx = new Transaction({
        recentBlockhash: blockhash,
        feePayer: publicKey,
      }).add(
        SystemProgram.transfer({
          fromPubkey: publicKey,
          toPubkey: new PublicKey('11111111111111111111111111111111'),
          lamports: 0,
        })
      );

      let sig = null;
      try {
        sig = await sendTransaction(tx, connection);
        setTxSig(sig);
      } catch { /* user may cancel */ }

      const earned = await closePosition(activePosition.id);
      setFinalYield(earned);
      setStatus('done');
      await refetchBalance();
    } catch (err) {
      setStatus('active');
      setError(err.message || 'Withdrawal failed.');
    }
  }, [activePosition, connection, publicKey, sendTransaction, closePosition, refetchBalance]);

  const handleReset = () => {
    setStatus('idle');
    setFinalYield(null);
    setTxSig(null);
    setError(null);
  };

  const vault = KAMINO_VAULTS[selectedVault] || KAMINO_VAULTS.stablecoin;
  const activeVault = activePosition ? KAMINO_VAULTS[activePosition.vault_strategy] : null;

  // ── render ────────────────────────────────────────────────────
  return (
    <div className="glass-card p-6 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-purple-900/40 border border-purple-800/50">
          <Shield size={18} className="text-purple-400" />
        </div>
        <div>
          <h3 className="font-semibold text-white text-sm">Automated Capital Protection</h3>
          <p className="text-xs text-slate-500">Kamino vault routing based on HippoVision AI</p>
        </div>
      </div>

      <AnimatePresence mode="wait">
        {/* ── DONE state ── */}
        {status === 'done' && (
          <motion.div
            key="done"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="text-center py-6 space-y-4"
          >
            <div className="w-14 h-14 rounded-2xl bg-teal-900/30 border border-teal-700/40 flex items-center justify-center mx-auto">
              <CheckCircle size={28} className="text-teal-400" />
            </div>
            <div>
              <p className="text-white font-semibold">Capital Retrieved</p>
              <p className="text-slate-400 text-sm mt-1">Vault position successfully closed</p>
            </div>
            {finalYield !== null && (
              <div
                className="inline-block px-5 py-3 rounded-xl"
                style={{ background: 'rgba(20,184,166,0.1)', border: '1px solid rgba(20,184,166,0.25)' }}
              >
                <p className="text-xs text-slate-400 mb-1">Yield Earned</p>
                <p className="text-2xl font-bold text-teal-400">${finalYield.toFixed(8)}</p>
                <p className="text-xs text-slate-500 mt-1">USDC + yield returned to wallet</p>
              </div>
            )}
            {txSig && (
              <a
                href={`https://solscan.io/tx/${txSig}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs text-slate-400 hover:text-teal-400 transition-colors"
              >
                <ExternalLink size={12} /> View on Solscan
              </a>
            )}
            <button onClick={handleReset} className="btn-teal w-full text-sm py-3">
              Open New Position
            </button>
          </motion.div>
        )}

        {/* ── ACTIVE position ── */}
        {(status === 'active' || (activePosition && status !== 'done')) && activePosition && (
          <motion.div
            key="active"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Active position card */}
            <div
              className="p-4 rounded-2xl"
              style={{
                background: `${activeVault?.color || '#14b8a6'}10`,
                border: `1px solid ${activeVault?.color || '#14b8a6'}35`,
                boxShadow: `0 0 20px ${activeVault?.glow || 'rgba(20,184,166,0.2)'}`,
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
                  <span className="text-xs font-semibold text-teal-300 uppercase tracking-wider">Position Active</span>
                </div>
                <span className="text-xs" style={{ color: activeVault?.color }}>
                  {activeVault?.label}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Deposited</p>
                  <p className="text-lg font-bold text-white">${(activePosition.usdc_deposited || 0).toFixed(2)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Yield Accruing</p>
                  <p className="text-lg font-bold"><LiveYield position={activePosition} /></p>
                </div>
              </div>
              <div className="mt-3 pt-3 border-t border-white/5">
                <div className="flex items-center gap-2">
                  <TrendingUp size={12} style={{ color: activeVault?.color }} />
                  <span className="text-xs" style={{ color: activeVault?.color }}>
                    {activeVault?.apy}% APY — compounding every second
                  </span>
                </div>
              </div>
            </div>

            {/* Withdraw */}
            <button
              onClick={handleWithdraw}
              disabled={status === 'withdrawing'}
              className="w-full flex items-center justify-center gap-2 py-3.5 px-6 rounded-2xl font-semibold text-sm transition-all duration-200"
              style={{
                background: status === 'withdrawing' ? 'rgba(248,113,113,0.1)' : 'rgba(248,113,113,0.15)',
                border: '1px solid rgba(248,113,113,0.35)',
                color: status === 'withdrawing' ? 'rgba(248,113,113,0.5)' : '#f87171',
                boxShadow: status !== 'withdrawing' ? '0 0 18px rgba(248,113,113,0.2)' : 'none',
              }}
            >
              {status === 'withdrawing' ? (
                <><Loader2 size={16} className="animate-spin" /> Withdrawing…</>
              ) : (
                <><Unlock size={16} /> Withdraw & End Lock</>
              )}
            </button>

            {error && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertTriangle size={12} /> {error}
              </p>
            )}
          </motion.div>
        )}

        {/* ── IDLE / input form ── */}
        {!activePosition && status !== 'done' && (
          <motion.div
            key="form"
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-4"
          >
            {/* Vault selection */}
            <div className="space-y-2">
              <p className="text-xs text-slate-400 font-semibold uppercase tracking-wider">Select Strategy</p>
              {Object.values(KAMINO_VAULTS).map(v => (
                <VaultCard
                  key={v.id}
                  vault={v}
                  recommended={recommendedVault}
                  selected={selectedVault}
                  onSelect={setSelectedVault}
                />
              ))}
            </div>

            {/* Amount input */}
            <div>
              <label className="text-xs text-slate-400 font-semibold uppercase tracking-wider block mb-1.5">
                USDC Amount to Lock
              </label>
              <div className="flex items-center gap-2">
                <div
                  className="flex-1 flex items-center gap-2 px-3 py-2.5 rounded-xl"
                  style={{ background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)' }}
                >
                  <DollarSign size={14} className="text-slate-500" />
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    placeholder="e.g. 50"
                    value={amount}
                    onChange={e => { setAmount(e.target.value); setError(null); }}
                    className="flex-1 bg-transparent text-white text-sm outline-none placeholder-slate-600"
                  />
                  {usdcBalance !== null && (
                    <button
                      onClick={() => setAmount(usdcBalance.toFixed(2))}
                      className="text-xs text-teal-400 hover:text-teal-300 font-semibold transition-colors"
                    >
                      MAX
                    </button>
                  )}
                </div>
              </div>
              {usdcBalance !== null && (
                <p className="text-xs text-slate-600 mt-1">
                  Available: ${usdcBalance.toFixed(2)} USDC
                </p>
              )}
            </div>

            {error && (
              <p className="text-xs text-red-400 flex items-center gap-1.5">
                <AlertTriangle size={12} /> {error}
              </p>
            )}

            {/* CTA */}
            {connected ? (
              <EmergencyLockButton
                amount={amount}
                status={status}
                vault={vault}
                onDeposit={handleDeposit}
              />
            ) : (
              <div
                className="text-center py-3 rounded-2xl text-sm text-slate-500"
                style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.07)' }}
              >
                Connect wallet to deploy capital
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
