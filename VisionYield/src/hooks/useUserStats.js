import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useUserStats(walletAddress) {
  const [stats, setStats] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchStats = async () => {
    if (!walletAddress) {
      setStats(null);
      setSessions([]);
      return;
    }
    setLoading(true);
    try {
      const { data: userData } = await supabase
        .from('users')
        .select('*')
        .eq('wallet_address', walletAddress)
        .single();

      const { data: sessionData } = await supabase
        .from('break_sessions')
        .select('*')
        .eq('wallet_address', walletAddress)
        .order('started_at', { ascending: false })
        .limit(10);

      setStats(userData || { total_breaks_taken: 0, total_yield_earned_usdc: 0 });
      setSessions(sessionData || []);
    } catch {
      setStats({ total_breaks_taken: 0, total_yield_earned_usdc: 0 });
      setSessions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, [walletAddress]);

  // Optimistically add a completed session to local state so the History
  // tab updates immediately without waiting for a Supabase round-trip.
  const addLocalSession = (session) => {
    setSessions(prev => [session, ...prev].slice(0, 20));
    setStats(prev => ({
      ...prev,
      total_breaks_taken: (prev?.total_breaks_taken || 0) + 1,
      total_yield_earned_usdc: (prev?.total_yield_earned_usdc || 0) + (session.yield_earned || 0),
    }));
  };

  return { stats, sessions, loading, refetch: fetchStats, addLocalSession };
}
