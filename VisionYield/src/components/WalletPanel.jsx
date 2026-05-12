import React from 'react';
import { motion } from 'framer-motion';
import { Wallet, RefreshCw, Zap, DollarSign, ArrowUpRight } from 'lucide-react';
import { WalletMultiButton } from '@solana/wallet-adapter-react-ui';
import { useWallet } from '@solana/wallet-adapter-react';
import { useWalletData } from '../hooks/useWalletData';
import { useUserStats } from '../hooks/useUserStats';

function StatCard({ icon: Icon, label, value, sub, accentColor = '#14b8a6' }) {
  return (
    <div className="glass-card p-4">
      <div className="flex items-center gap-2 mb-3">
        <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${accentColor}20`, border: `1px solid ${accentColor}30` }}>
          <Icon size={14} style={{ color: accentColor }} />
        </div>
        <span className="text-xs text-slate-400 font-medium">{label}</span>
      </div>
      <div className="text-xl font-bold text-white">{value ?? '—'}</div>
      {sub && <div className="text-xs text-slate-500 mt-0.5">{sub}</div>}
    </div>
  );
}

export default function WalletPanel() {
  const { publicKey, connected } = useWallet();
  const walletAddress = publicKey?.toBase58();
  const { solBalance, usdcBalance, loading: walletLoading, refetch } = useWalletData();
  const { stats, loading: statsLoading } = useUserStats(walletAddress);

  const shortAddr = walletAddress ? `${walletAddress.slice(0, 4)}…${walletAddress.slice(-4)}` : '';

  return (
    <div className="glass-card p-6">
      <div className="flex items-center justify-between mb-5">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-xl flex items-center justify-center bg-teal-900/40 border border-teal-800/50">
            <Wallet size={18} className="text-teal-400" />
          </div>
          <div>
            <h3 className="font-semibold text-white text-sm">Wallet Overview</h3>
            <p className="text-xs text-slate-500">Quicknode-powered live data</p>
          </div>
        </div>
        {connected && (
          <button onClick={refetch} className="p-2 rounded-lg hover:bg-white/5 text-slate-500 hover:text-teal-400 transition-colors">
            <RefreshCw size={14} className={walletLoading ? 'animate-spin' : ''} />
          </button>
        )}
      </div>

      {!connected ? (
        <div className="text-center py-6">
          <div className="w-14 h-14 rounded-2xl bg-teal-900/30 border border-teal-800/40 flex items-center justify-center mx-auto mb-4">
            <Wallet size={24} className="text-teal-500" />
          </div>
          <p className="text-slate-400 text-sm mb-4">Connect your wallet to view your balances and start earning yield on breaks</p>
          <div className="flex justify-center">
            <WalletMultiButton />
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {/* Address */}
          <div className="flex items-center justify-between p-3 rounded-xl" style={{ background: 'rgba(20,184,166,0.06)', border: '1px solid rgba(20,184,166,0.15)' }}>
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full bg-teal-400 animate-pulse" />
              <span className="text-xs font-mono text-teal-300">{shortAddr}</span>
            </div>
            <a
              href={`https://solscan.io/account/${walletAddress}`}
              target="_blank"
              rel="noopener noreferrer"
              className="text-slate-500 hover:text-teal-400 transition-colors"
            >
              <ArrowUpRight size={13} />
            </a>
          </div>

          {/* Balances */}
          <div className="grid grid-cols-2 gap-3">
            <StatCard
              icon={Zap}
              label="SOL Balance"
              value={solBalance !== null ? `${solBalance.toFixed(3)} SOL` : walletLoading ? '...' : '0 SOL'}
              sub="Native"
              accentColor="#a78bfa"
            />
            <StatCard
              icon={DollarSign}
              label="USDC Balance"
              value={usdcBalance !== null ? `$${usdcBalance.toFixed(2)}` : walletLoading ? '...' : '$0.00'}
              sub="Available to deploy"
              accentColor="#14b8a6"
            />
          </div>

          {/* Break Stats */}
          {stats && (
            <div className="p-4 rounded-xl" style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}>
              <div className="text-xs text-slate-500 font-medium mb-3">Your VisionYield Journey</div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-xl font-bold text-white">{stats.total_breaks_taken || 0}</div>
                  <div className="text-xs text-slate-500">Recovery Breaks</div>
                </div>
                <div>
                  <div className="text-xl font-bold text-teal-400">${(stats.total_yield_earned_usdc || 0).toFixed(4)}</div>
                  <div className="text-xs text-slate-500">Total Yield Earned</div>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
