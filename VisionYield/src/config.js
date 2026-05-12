const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'https://api.eitherway.ai';

export const DIALECT_PROXY = `${API_BASE_URL}/api/dialect`;
export const PROXY_API = (url) => `${API_BASE_URL}/api/proxy-api?url=${encodeURIComponent(url)}`;
export const SOLANA_RPC_PROXY = `${API_BASE_URL}/api/solana/rpc`;
export const QUICKNODE_RPC = `${API_BASE_URL}/api/quicknode/rpc/solana`;

// Kamino constants
export const KAMINO_MAIN_MARKET = '7u3HeHxYDLhnCoErrtycNokbQYbWGzLs6JSDqGAv5PfF';
export const USDC_RESERVE_MAIN = 'D6q6wuQSrifJKZYpR1M8R4YawnLDtDsMmWM1NbBmgJ59';

// Kamino vault strategies
export const KAMINO_VAULTS = {
  stablecoin: {
    id: 'stablecoin',
    label: 'Kamino Stablecoin Vault',
    sublabel: 'USDC Prime · Low Risk',
    apy: 4.2,
    risk: 'Low',
    color: '#14b8a6',
    glow: 'rgba(20,184,166,0.35)',
    icon: '🛡️',
    strategy: 'Single-asset USDC lending to blue-chip borrowers. Capital preserved, yield optimized.',
  },
  liquidity: {
    id: 'liquidity',
    label: 'Kamino Automated Liquidity',
    sublabel: 'JLP Vault · High Fee Compounding',
    apy: 12.7,
    risk: 'Medium',
    color: '#a78bfa',
    glow: 'rgba(167,139,250,0.35)',
    icon: '⚡',
    strategy: 'Concentrated LP positions auto-rebalanced by Kamino. Captures volatility as fee revenue.',
  },
};

// Kamino USDC Prime vault address
export const USDC_PRIME_VAULT = 'GNoMRKyPDTBPMNMBtPLqPnLpHNGfXaSX9xkZiGGsERf9';

// Token mints
export const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
export const SOL_MINT = 'So11111111111111111111111111111111111111112';

// Stress thresholds
export const STRESS_HIGH_THRESHOLD = 5.0; // % price swing
export const STRESS_MEDIUM_THRESHOLD = 2.5;

// Break duration in seconds
export const BREAK_DURATION = 20 * 60; // 20 minutes

// HippoVision thresholds
export const BURNOUT_HIGH = 65;
export const BURNOUT_MEDIUM = 38;
