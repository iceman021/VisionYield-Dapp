/**
 * useKaminoPositions — tracks active Kamino vault positions.
 *
 * Strategy: primary store = Supabase; graceful fallback to localStorage
 * so the app works even when the backend migration hasn't applied yet.
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { KAMINO_VAULTS } from '../config';

const LS_KEY = (wallet) => `visionyield_positions_${wallet}`;

// ── localStorage helpers ───────────────────────────────────────
function lsRead(wallet) {
  try {
    const raw = localStorage.getItem(LS_KEY(wallet));
    return raw ? JSON.parse(raw) : [];
  } catch { return []; }
}
function lsWrite(wallet, rows) {
  try { localStorage.setItem(LS_KEY(wallet), JSON.stringify(rows)); } catch { /* noop */ }
}

// ── yield accrual math ─────────────────────────────────────────
export function computeYield(position) {
  if (!position?.opened_at) return 0;
  const secondsOpen = (Date.now() - new Date(position.opened_at).getTime()) / 1000;
  const apy = KAMINO_VAULTS[position.vault_strategy]?.apy || 4.2;
  const yearFraction = secondsOpen / (365 * 24 * 3600);
  return (position.usdc_deposited || 0) * (apy / 100) * yearFraction;
}

export function useKaminoPositions(walletAddress) {
  const [positions, setPositions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [useDb, setUseDb] = useState(true); // flip to false if Supabase unavailable
  const mountedRef = useRef(true);

  // ── load ───────────────────────────────────────────────────────
  const load = useCallback(async () => {
    if (!walletAddress) { setLoading(false); return; }
    setLoading(true);

    if (useDb) {
      try {
        const { data, error } = await supabase
          .from('kamino_positions')
          .select('*')
          .eq('wallet_address', walletAddress)
          .order('created_at', { ascending: false });

        if (error) throw error;
        if (!mountedRef.current) return;
        setPositions(data || []);
        lsWrite(walletAddress, data || []); // keep local cache in sync
        setLoading(false);
        return;
      } catch {
        // Supabase unavailable — fall back to localStorage
        setUseDb(false);
      }
    }

    // localStorage fallback
    const rows = lsRead(walletAddress);
    if (mountedRef.current) { setPositions(rows); setLoading(false); }
  }, [walletAddress, useDb]);

  useEffect(() => {
    mountedRef.current = true;
    load();
    return () => { mountedRef.current = false; };
  }, [load]);

  // ── open position ──────────────────────────────────────────────
  const openPosition = useCallback(async ({
    vaultStrategy,
    usdcDeposited,
    marketRegime,
    burnoutRisk,
  }) => {
    if (!walletAddress) throw new Error('Wallet not connected');

    const now = new Date().toISOString();
    const newPos = {
      id: crypto.randomUUID?.() || `${Date.now()}`,
      wallet_address: walletAddress,
      vault_strategy: vaultStrategy,
      usdc_deposited: usdcDeposited,
      opened_at: now,
      closed_at: null,
      yield_earned: 0,
      market_regime: marketRegime || null,
      burnout_risk: burnoutRisk || null,
      is_active: true,
      created_at: now,
    };

    if (useDb) {
      try {
        const { data, error } = await supabase
          .from('kamino_positions')
          .insert({
            wallet_address: walletAddress,
            vault_strategy: vaultStrategy,
            usdc_deposited: usdcDeposited,
            market_regime: marketRegime || null,
            burnout_risk: burnoutRisk || null,
          })
          .select()
          .single();

        if (error) throw error;
        const row = data;
        const updated = [row, ...positions];
        setPositions(updated);
        lsWrite(walletAddress, updated);
        return row;
      } catch {
        setUseDb(false); // fall through to localStorage
      }
    }

    const updated = [newPos, ...positions];
    setPositions(updated);
    lsWrite(walletAddress, updated);
    return newPos;
  }, [walletAddress, positions, useDb]);

  // ── close position ─────────────────────────────────────────────
  const closePosition = useCallback(async (positionId) => {
    const pos = positions.find(p => p.id === positionId);
    if (!pos) return;

    const yieldEarned = computeYield(pos);
    const now = new Date().toISOString();

    if (useDb) {
      try {
        const { error } = await supabase
          .from('kamino_positions')
          .update({ is_active: false, closed_at: now, yield_earned: yieldEarned })
          .eq('id', positionId);
        if (error) throw error;
      } catch {
        setUseDb(false);
      }
    }

    const updated = positions.map(p =>
      p.id === positionId ? { ...p, is_active: false, closed_at: now, yield_earned: yieldEarned } : p
    );
    setPositions(updated);
    lsWrite(walletAddress, updated);
    return yieldEarned;
  }, [walletAddress, positions, useDb]);

  const activePosition = positions.find(p => p.is_active) || null;

  return { positions, activePosition, loading, openPosition, closePosition, refetch: load };
}
