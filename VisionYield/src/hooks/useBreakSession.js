import { useState, useEffect, useRef, useCallback } from 'react';
import { BREAK_DURATION } from '../config';
import { supabase } from '../lib/supabase';

export function useBreakSession(walletAddress) {
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [timeLeft, setTimeLeft] = useState(BREAK_DURATION);
  const [sessionId, setSessionId] = useState(null);
  const [depositAmount, setDepositAmount] = useState(0);
  const [breakComplete, setBreakComplete] = useState(false);
  const [yieldEarned, setYieldEarned] = useState(0);
  // Vault + duration metadata set when a break starts
  const [vaultApy, setVaultApy] = useState(4.2);
  const [durationSeconds, setDurationSeconds] = useState(BREAK_DURATION);
  const intervalRef = useRef(null);
  // Store annualRate for endBreak closure
  const annualRateRef = useRef(0.042);
  const durationSecondsRef = useRef(BREAK_DURATION);

  const startBreak = useCallback(async (usdcAmount, marketCondition = 'normal', _txSig = null, vaultConfig = {}) => {
    if (!walletAddress) return;

    const {
      vaultId = 'stablecoin',
      vaultApy: apy = 4.2,
      durationSeconds: durSecs = BREAK_DURATION,
    } = vaultConfig;

    // Store for endBreak
    annualRateRef.current = apy / 100;
    durationSecondsRef.current = durSecs;
    setVaultApy(apy);
    setDurationSeconds(durSecs);

    const { data, error } = await supabase.from('break_sessions').insert({
      wallet_address: walletAddress,
      market_condition: marketCondition,
      duration: durSecs,
      usdc_deposited: usdcAmount,
      completed: false,
    }).select().single();

    if (!error && data) setSessionId(data.id);

    setDepositAmount(usdcAmount);
    setTimeLeft(durSecs);
    setIsOnBreak(true);
    setBreakComplete(false);
    setYieldEarned(0);

    // Upsert user record
    await supabase.from('users').upsert({
      wallet_address: walletAddress,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'wallet_address', ignoreDuplicates: true }).then(() => {}, () => {});
  }, [walletAddress]);

  const endBreak = useCallback(async (txSignature = null) => {
    if (!walletAddress) return;

    // Yield = principal × annualRate × (break duration / seconds per year)
    const breakFraction = durationSecondsRef.current / (365 * 24 * 3600);
    const estimatedYield = depositAmount * annualRateRef.current * breakFraction;

    setYieldEarned(estimatedYield);
    setIsOnBreak(false);
    setBreakComplete(true);

    if (sessionId) {
      await supabase.from('break_sessions').update({
        completed: true,
        yield_earned: estimatedYield,
        kamino_tx_signature: txSignature,
        completed_at: new Date().toISOString(),
      }).eq('id', sessionId);
    }

    // Update user totals
    const { data: userData } = await supabase
      .from('users')
      .select('total_breaks_taken, total_yield_earned_usdc')
      .eq('wallet_address', walletAddress)
      .single();

    if (userData) {
      await supabase.from('users').update({
        total_breaks_taken: (userData.total_breaks_taken || 0) + 1,
        total_yield_earned_usdc: (userData.total_yield_earned_usdc || 0) + estimatedYield,
        updated_at: new Date().toISOString(),
      }).eq('wallet_address', walletAddress);
    } else {
      await supabase.from('users').upsert({
        wallet_address: walletAddress,
        total_breaks_taken: 1,
        total_yield_earned_usdc: estimatedYield,
        updated_at: new Date().toISOString(),
      });
    }
  }, [walletAddress, sessionId, depositAmount]);

  const extendBreak = useCallback((additionalSeconds) => {
    if (additionalSeconds <= 0) return;
    setTimeLeft(prev => prev + additionalSeconds);
    durationSecondsRef.current += additionalSeconds;
    setDurationSeconds(prev => prev + additionalSeconds);
  }, []);

  const cancelBreak = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsOnBreak(false);
    setTimeLeft(durationSecondsRef.current);
    setSessionId(null);
  }, []);

  const resetBreak = useCallback(() => {
    setBreakComplete(false);
    setTimeLeft(BREAK_DURATION);
    setYieldEarned(0);
    setDepositAmount(0);
    setSessionId(null);
    setVaultApy(4.2);
    setDurationSeconds(BREAK_DURATION);
    annualRateRef.current = 0.042;
    durationSecondsRef.current = BREAK_DURATION;
  }, []);

  useEffect(() => {
    if (isOnBreak && timeLeft > 0) {
      intervalRef.current = setInterval(() => {
        setTimeLeft(prev => {
          if (prev <= 1) {
            clearInterval(intervalRef.current);
            endBreak();
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    }
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isOnBreak, endBreak]);

  const totalDur = durationSeconds || BREAK_DURATION;
  const progress = ((totalDur - timeLeft) / totalDur) * 100;
  const minutes = Math.floor(timeLeft / 60);
  const seconds = timeLeft % 60;

  return {
    isOnBreak,
    timeLeft,
    progress,
    minutes,
    seconds,
    sessionId,
    depositAmount,
    breakComplete,
    yieldEarned,
    vaultApy,
    durationSeconds,
    startBreak,
    extendBreak,
    cancelBreak,
    resetBreak,
  };
}
