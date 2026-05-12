import { useState, useEffect, useRef } from 'react';
import { DIALECT_PROXY, STRESS_HIGH_THRESHOLD, STRESS_MEDIUM_THRESHOLD } from '../config';

const POLL_INTERVAL = 30000; // 30 seconds

const TRACKED_TOKENS = [
  { mint: 'So11111111111111111111111111111111111111112', symbol: 'SOL', icon: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png' },
  { mint: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', symbol: 'JUP', icon: 'https://static.jup.ag/jup/icon.png' },
  { mint: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', symbol: 'BONK', icon: 'https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I' },
];

const MINTS_CSV = TRACKED_TOKENS.map(t => t.mint).join(',');



export function useMarketStress() {
  const [tokens, setTokens] = useState([]);
  const [stressLevel, setStressLevel] = useState('low');
  const [stressScore, setStressScore] = useState(0);
  const [loading, setLoading] = useState(true);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [alertVisible, setAlertVisible] = useState(false);
  const prevLevelRef = useRef('low');
  const mountedRef = useRef(true);

  const fetchMarketData = async () => {
    try {
      // Jupiter Price API v3 via DIALECT_PROXY — authoritative live prices
      const res = await fetch(`${DIALECT_PROXY}/api.jup.ag/price/v3?ids=${MINTS_CSV}`);
      if (!res.ok) throw new Error(`Jupiter price API ${res.status}`);
      const json = await res.json();

      const tokenData = TRACKED_TOKENS.map(t => {
        const item = json?.[t.mint];
        return {
          symbol: t.symbol,
          mint: t.mint,
          icon: t.icon,
          price: item?.usdPrice ?? 0,
          priceChange24h: item?.priceChange24h ?? 0,
          liquidity: item?.liquidity ?? 0,
        };
      });

      if (!mountedRef.current) return;

      const weights = [0.6, 0.25, 0.15];
      const score = tokenData.reduce((acc, t, i) => acc + Math.abs(t.priceChange24h) * weights[i], 0);
      let level = 'low';
      if (score >= STRESS_HIGH_THRESHOLD) level = 'high';
      else if (score >= STRESS_MEDIUM_THRESHOLD) level = 'medium';

      const wasLow = prevLevelRef.current !== 'high' && level === 'high';
      prevLevelRef.current = level;

      setTokens(tokenData);
      setStressScore(parseFloat(score.toFixed(2)));
      setStressLevel(level);
      setLastUpdated(new Date());
      setLoading(false);

      if (wasLow) {
        setAlertVisible(true);
        setTimeout(() => { if (mountedRef.current) setAlertVisible(false); }, 10000);
      }
    } catch (err) {
      if (!mountedRef.current) return;
      console.warn('[useMarketStress] fetch failed:', err.message);
      if (!tokens.length) {
        setTokens(TRACKED_TOKENS.map(t => ({ symbol: t.symbol, mint: t.mint, icon: t.icon, price: 0, priceChange24h: 0, liquidity: 0 })));
      }
      setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    fetchMarketData();
    const id = setInterval(fetchMarketData, POLL_INTERVAL);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const dismissAlert = () => setAlertVisible(false);

  return { tokens, stressLevel, stressScore, loading, lastUpdated, alertVisible, dismissAlert, refetch: fetchMarketData };
}
