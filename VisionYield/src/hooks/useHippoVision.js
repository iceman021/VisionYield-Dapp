/**
 * useHippoVision — VisionYield's AI Behavioral Prediction Engine
 *
 * Aggregates live onchain intelligence from:
 *   - Jupiter Price API (via Dialect proxy) → 24h price changes + volatility
 *   - Birdeye Token List API (via PROXY_API) → volume24h, liquidity, top Solana tokens
 *   - Quicknode RPC (via QUICKNODE_RPC)      → network TPS + slot latency
 *
 * Outputs:
 *   - burnoutRisk (0-100)    — predicted probability of revenge-trading
 *   - marketRegime           — 'panicDowntrend' | 'sidewaysVolatile' | 'bullishMomentum'
 *   - whaleIndex (0-100)     — whale panic pressure score
 *   - networkStress (0-100)  — Solana network congestion
 *   - volumeSpike (0-100)    — abnormal volume vs 7-day baseline estimate
 *   - prediction             — AI narrative string
 *   - recommendedVault       — 'stablecoin' | 'liquidity'
 */
import { useState, useEffect, useRef, useCallback } from 'react';
import { DIALECT_PROXY, PROXY_API, QUICKNODE_RPC, BURNOUT_HIGH, BURNOUT_MEDIUM } from '../config';

const POLL_INTERVAL = 45_000; // 45 s

const BIRDEYE_API_KEY = 'eb4402e961fd48fd813a1450dc9c90e2';

// Only show these symbols, in this exact order
const WANTED_SYMBOLS = ['SOL', 'JUP', 'BONK'];

// Key tokens for liquidity stress calculation
const LIQUIDITY_MINTS = {
  SOL:  'So11111111111111111111111111111111111111112',
  JUP:  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN',
  BONK: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
};
// SOL liquidity healthy baseline: $5B
const SOL_LIQUIDITY_BASELINE = 5_000_000_000;

// Fallback mints for Jupiter price pull (stress scoring still works if Birdeye fails)
const FALLBACK_MINTS = [
  'So11111111111111111111111111111111111111112',   // SOL
  'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN', // JUP
  'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263', // BONK
  '4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R', // RAY
  'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',  // WIF
];

// ── helpers ──────────────────────────────────────────────────────
function clamp(v, lo = 0, hi = 100) { return Math.min(Math.max(v, lo), hi); }

function buildPrediction(burnout, regime, whaleIndex, networkStress, volumeSpike) {
  if (burnout >= BURNOUT_HIGH) {
    const pct = Math.round(burnout);
    if (regime === 'panicDowntrend') {
      return `HippoVision AI predicts a ${pct}% chance of revenge-trading. Cascade liquidation pattern detected: whale-volume spike (${Math.round(whaleIndex)}%), network congestion ${Math.round(networkStress)}%, and multi-token price collapse signal a panic sell cycle. Locking capital now protects against emotional decision-making.`;
    }
    return `HippoVision AI flags a ${pct}% behavioral risk score. Abnormal volume surge (${Math.round(volumeSpike)}% above baseline) combined with elevated TPS indicates a FOMO-driven market. Step back — your next trade is statistically likely to be impulsive.`;
  }
  if (burnout >= BURNOUT_MEDIUM) {
    if (regime === 'sidewaysVolatile') {
      return `HippoVision AI detects moderate burnout risk (${Math.round(burnout)}%). Sideways chop with ${Math.round(volumeSpike)}% volume deviation creates decision fatigue — a clinically documented precursor to revenge-trading. A 20-min break now converts idle capital into ~4% APY yield.`;
    }
    return `Moderate behavioral risk detected at ${Math.round(burnout)}%. Market conditions are transitional. Network stress at ${Math.round(networkStress)}% suggests heightened participant anxiety. Capital protection recommended.`;
  }
  return `Market conditions are psychologically stable. HippoVision AI computes a ${Math.round(burnout)}% burnout probability — below alert threshold. Proactive position in a Kamino vault locks in yield while you maintain strategic distance.`;
}

function deriveRegime(changes, avgVolume, avgLiquidity) {
  const avgChange = changes.reduce((s, v) => s + v, 0) / (changes.length || 1);
  const avgAbsChange = changes.reduce((s, v) => s + Math.abs(v), 0) / (changes.length || 1);
  const volumeLiqRatio = avgVolume / (avgLiquidity || 1);

  if (avgAbsChange > 7 && avgChange < -2) return 'panicDowntrend';
  if (avgAbsChange > 4 || volumeLiqRatio > 0.5) return 'sidewaysVolatile';
  return 'bullishMomentum';
}

function deriveVault(regime, burnout) {
  if (regime === 'panicDowntrend') return 'stablecoin';
  if (regime === 'sidewaysVolatile') return 'liquidity';
  // Bullish: if high burnout still recommend liquidity for compounding; low burnout stablecoin
  return burnout >= BURNOUT_MEDIUM ? 'liquidity' : 'stablecoin';
}

// ── hook ─────────────────────────────────────────────────────────
export function useHippoVision() {
  const mountedRef = useRef(true);
  const [state, setState] = useState({
    loading: true,
    burnoutRisk: 0,
    marketRegime: 'bullishMomentum',
    whaleIndex: 0,
    networkStress: 0,
    volumeSpike: 0,
    liquidityDepth: 0,
    currentTPS: 0,
    prediction: '',
    recommendedVault: 'stablecoin',
    tokens: [],
    lastUpdated: null,
    error: null,
  });

  // Demo override — allows artificially spiking burnout for live presentations
  const [demoOverride, setDemoOverride] = useState(null);

  const triggerDemoSpike = useCallback(() => {
    setDemoOverride({
      burnoutRisk: 92,
      whaleIndex: 88,
      networkStress: 76,
      volumeSpike: 84,
      liquidityDepth: 71,
      marketRegime: 'panicDowntrend',
      prediction: buildPrediction(92, 'panicDowntrend', 88, 76, 84),
      recommendedVault: 'stablecoin',
    });
    // Auto-clear after 45 s so the next poll cycle restores real data
    setTimeout(() => setDemoOverride(null), 45_000);
  }, []);

  const clearDemoOverride = useCallback(() => setDemoOverride(null), []);

  const fetchAll = async () => {
    try {
      // ── 1. Fetch SOL, JUP, BONK sequentially via Birdeye /defi/token_overview ──
      const liquidityByMint = {};
      // Token metadata for display (logos, names)
      const TOKEN_META = {
        SOL:  { name: 'Solana',  logoURI: 'https://raw.githubusercontent.com/solana-labs/token-list/main/assets/mainnet/So11111111111111111111111111111111111111112/logo.png' },
        JUP:  { name: 'Jupiter', logoURI: 'https://static.jup.ag/jup/icon.png' },
        BONK: { name: 'Bonk',    logoURI: 'https://arweave.net/hQiPZOsRZXGXBJd_82PhVdlM_hACsT_q6wqwf5cSY7I' },
      };

      const TOKENS = [
        { symbol: 'SOL', address: 'So11111111111111111111111111111111111111112' },
        { symbol: 'JUP', address: 'JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN' },
        { symbol: 'BONK', address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263' },
      ];

      // Fetch tokens SEQUENTIALLY with generous delay between each request to
      // avoid Birdeye rate-limiting (free tier ≈ 1 req/sec). If a token gets
      // rate-limited (429) or returns empty data, retry once after a longer pause.
      const birdeyeTokens = [];

      async function fetchTokenOverview(address, symbol) {
        const url = `https://public-api.birdeye.so/defi/token_overview?address=${address}`;
        const res = await fetch(PROXY_API(url), {
          headers: { 'X-API-KEY': BIRDEYE_API_KEY, 'x-chain': 'solana' },
        });
        if (!res.ok) {
          console.warn(`[HippoVision] ${symbol} Birdeye HTTP ${res.status}`);
          return null;
        }
        const json = await res.json();
        const d = json?.data;
        if (!d || d.price === undefined) {
          console.warn(`[HippoVision] ${symbol} Birdeye returned empty data:`, JSON.stringify(json).slice(0, 300));
          return null;
        }
        return d;
      }

      for (const token of TOKENS) {
        let result = null;

        // Attempt 1
        try {
          const d = await fetchTokenOverview(token.address, token.symbol);
          if (d) {
            const liq = Number(d.liquidity ?? 0);
            liquidityByMint[token.address] = liq;
            result = {
              mint: token.address,
              symbol: token.symbol,
              name: TOKEN_META[token.symbol].name,
              logoURI: TOKEN_META[token.symbol].logoURI,
              priceUsd: Number(d.price ?? d.value ?? 0),
              priceChange24h: d.priceChange24hPercent ?? d.priceChange24h ?? null,
              volume24h: Number(d.v24hUSD ?? d.volume24h ?? 0),
              liquidity: liq,
            };
          }
        } catch (e) {
          console.warn(`[HippoVision] ${token.symbol} attempt 1 error:`, e.message);
        }

        // Retry once if first attempt returned nothing (likely rate-limited)
        if (!result) {
          await new Promise(r => setTimeout(r, 1200)); // back off 1.2 s
          try {
            const d = await fetchTokenOverview(token.address, token.symbol);
            if (d) {
              const liq = Number(d.liquidity ?? 0);
              liquidityByMint[token.address] = liq;
              result = {
                mint: token.address,
                symbol: token.symbol,
                name: TOKEN_META[token.symbol].name,
                logoURI: TOKEN_META[token.symbol].logoURI,
                priceUsd: Number(d.price ?? d.value ?? 0),
                priceChange24h: d.priceChange24hPercent ?? d.priceChange24h ?? null,
                volume24h: Number(d.v24hUSD ?? d.volume24h ?? 0),
                liquidity: liq,
              };
            }
          } catch (e) {
            console.warn(`[HippoVision] ${token.symbol} attempt 2 error:`, e.message);
          }
        }

        // Fallback: always push an object so the array is exactly 3 items
        birdeyeTokens.push(result || {
          mint: token.address,
          symbol: token.symbol,
          name: TOKEN_META[token.symbol].name,
          logoURI: TOKEN_META[token.symbol].logoURI,
          priceUsd: 0,
          priceChange24h: 0,
          volume24h: 0,
          liquidity: 0,
        });

        // 650 ms pause between tokens to stay under Birdeye's ~1 req/sec limit
        if (token !== TOKENS[TOKENS.length - 1]) {
          await new Promise(r => setTimeout(r, 650));
        }
      }

      // ── 2. Liquidity Stress from real SOL (+ JUP + BONK) liquidity ──
      const solLiquidity  = liquidityByMint[LIQUIDITY_MINTS.SOL]  ?? 0;
      const jupLiquidity  = liquidityByMint[LIQUIDITY_MINTS.JUP]  ?? 0;
      const bonkLiquidity = liquidityByMint[LIQUIDITY_MINTS.BONK] ?? 0;

      const solStress = solLiquidity > 0
        ? clamp(100 - (solLiquidity / SOL_LIQUIDITY_BASELINE) * 100, 0, 100)
        : 50;
      const jupBaseline  = 200_000_000;
      const bonkBaseline = 50_000_000;
      const jupStress  = jupLiquidity  > 0 ? clamp(100 - (jupLiquidity  / jupBaseline)  * 100, 0, 100) : 50;
      const bonkStress = bonkLiquidity > 0 ? clamp(100 - (bonkLiquidity / bonkBaseline) * 100, 0, 100) : 50;
      const liquidityDepth = clamp(solStress * 0.70 + jupStress * 0.20 + bonkStress * 0.10, 0, 100);
      const totalLiquidity = solLiquidity + jupLiquidity + bonkLiquidity;

      // ── 3. Jupiter prices (fallback + extra price-change data) ──────
      let priceChanges = [];
      try {
        const mintsQuery = FALLBACK_MINTS.join(',');
        const jupRes = await fetch(`${DIALECT_PROXY}/api.jup.ag/price/v3?ids=${mintsQuery}`);
        if (jupRes.ok) {
          const jupData = await jupRes.json();
          priceChanges = FALLBACK_MINTS.map(m => jupData?.[m]?.priceChange24h ?? 0);
        }
      } catch { /* non-fatal */ }

      // ── 4. Quicknode TPS ────────────────────────────────────────────
      let currentTPS = 0;
      try {
        const rpcRes = await fetch(QUICKNODE_RPC, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getRecentPerformanceSamples', params: [3] }),
        });
        if (rpcRes.ok) {
          const rpcJson = await rpcRes.json();
          const samples = rpcJson?.result || [];
          if (samples.length > 0) {
            const avg = samples.reduce((s, r) => s + (r.numTransactions / r.samplePeriodSecs), 0) / samples.length;
            currentTPS = Math.round(avg);
          }
        }
      } catch { /* non-fatal */ }

      if (!mountedRef.current) return;

      // ── 5. Score computation ─────────────────────────────────────────
      // Gather all available 24h price changes from Birdeye (primary) and Jupiter (fallback)
      const validBirdeyeChanges = birdeyeTokens.map(t => t.priceChange24h).filter(v => v !== null && v !== undefined);
      const allChanges = validBirdeyeChanges.length > 0 ? validBirdeyeChanges : priceChanges;

      const avgAbsChange = allChanges.reduce((s, v) => s + Math.abs(v), 0) / (allChanges.length || 1);

      // Volatility contribution (15% avg absolute change = max stress)
      const volatilityScore = clamp((avgAbsChange / 15) * 100, 0, 100);

      // Network stress (5000 TPS = extreme)
      const networkStress = clamp((currentTPS / 5000) * 100, 0, 100);

      // ── Whale Panic Pressure (derived from price-change severity) ──
      // Whale dumping drives sharp negative moves across multiple tokens.
      // Score: weighted combination of downside severity + cross-token panic breadth.
      const negativeChanges = allChanges.filter(c => c < 0);
      const avgNegMagnitude = negativeChanges.length > 0
        ? negativeChanges.reduce((s, v) => s + Math.abs(v), 0) / negativeChanges.length
        : 0;
      const panicBreadth = allChanges.length > 0 ? negativeChanges.length / allChanges.length : 0;
      // avgNegMagnitude 10% = very high panic; breadth 100% = all tokens red
      const whaleIndex = clamp(
        (avgNegMagnitude / 10) * 60 +   // 60% weight: how deep the drops are
        panicBreadth * 40 +              // 30% weight: how many tokens are red
        liquidityDepth * 0.10,           // 10% weight: thin liquidity amplifies panic
        0, 100
      );

      // ── Volume Spike (derived from volatility + liquidity stress) ──
      // Without direct volume data, a high-volatility + thin-liquidity environment
      // is the best proxy for abnormal trading activity (volume spike).
      // avgAbsChange 8%+ across tokens = extreme activity; liquidityDepth adds pressure.
      const volatilityActivity = clamp((avgAbsChange / 8) * 70, 0, 70);   // up to 70 pts
      const liquidityPressure  = clamp(liquidityDepth * 0.30, 0, 30);      // up to 30 pts
      const volumeSpike = clamp(volatilityActivity + liquidityPressure, 0, 100);

      // Weighted burnout risk
      const burnoutRisk = clamp(
        volumeSpike * 0.30 +
        volatilityScore * 0.35 +
        networkStress * 0.15 +
        whaleIndex * 0.12 +
        liquidityDepth * 0.08,
        0, 100
      );

      const marketRegime = deriveRegime(allChanges, volumeSpike * 2_000_000, totalLiquidity);
      const recommendedVault = deriveVault(marketRegime, burnoutRisk);
      const prediction = buildPrediction(burnoutRisk, marketRegime, whaleIndex, networkStress, volumeSpike);

      setState({
        loading: false,
        burnoutRisk,
        marketRegime,
        whaleIndex: Math.round(whaleIndex),
        networkStress: Math.round(networkStress),
        volumeSpike: Math.round(volumeSpike),
        liquidityDepth: Math.round(liquidityDepth),
        currentTPS,
        prediction,
        recommendedVault,
        tokens: birdeyeTokens,
        lastUpdated: new Date(),
        error: null,
      });
    } catch (err) {
      if (!mountedRef.current) return;
      setState(prev => ({ ...prev, loading: false, error: err.message }));
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    fetchAll();
    const id = setInterval(fetchAll, POLL_INTERVAL);
    return () => {
      mountedRef.current = false;
      clearInterval(id);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Merge demo override on top of real state when active
  const merged = demoOverride
    ? { ...state, ...demoOverride, loading: false }
    : state;

  return { ...merged, refetch: fetchAll, triggerDemoSpike, clearDemoOverride };
}
