import { useState, useEffect, useRef } from 'react';
import { useWallet } from '@solana/wallet-adapter-react';
import { QUICKNODE_RPC } from '../config';

async function quicknodeCall(method, params = []) {
  const res = await fetch(QUICKNODE_RPC, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
  });
  if (!res.ok) throw new Error(`RPC error: ${res.status}`);
  const data = await res.json();
  if (data.error) throw new Error(data.error.message);
  return data.result;
}

export function useWalletData() {
  const { publicKey, connected } = useWallet();
  const [solBalance, setSolBalance] = useState(null);
  const [usdcBalance, setUsdcBalance] = useState(null);
  const [recentTxCount, setRecentTxCount] = useState(null);
  const [loading, setLoading] = useState(false);
  const mountedRef = useRef(true);
  const pollingRef = useRef(null);

  const USDC_MINT = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
  const TOKEN_PROGRAM = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA';

  const fetchData = async () => {
    if (!publicKey || !connected) return;
    setLoading(true);
    try {
      // SOL balance
      const balResult = await quicknodeCall('getBalance', [publicKey.toBase58(), { commitment: 'confirmed' }]);
      const sol = (balResult?.value ?? 0) / 1e9;

      // USDC token accounts
      const tokenAccounts = await quicknodeCall('getTokenAccountsByOwner', [
        publicKey.toBase58(),
        { mint: USDC_MINT },
        { encoding: 'jsonParsed', commitment: 'confirmed' },
      ]);
      let usdc = 0;
      if (tokenAccounts?.value?.length > 0) {
        for (const acc of tokenAccounts.value) {
          const amount = acc.account?.data?.parsed?.info?.tokenAmount?.uiAmount;
          if (amount) usdc += amount;
        }
      }

      // Recent tx signatures (last 5)
      const sigs = await quicknodeCall('getSignaturesForAddress', [
        publicKey.toBase58(),
        { limit: 5 },
      ]);

      if (!mountedRef.current) return;
      setSolBalance(sol);
      setUsdcBalance(usdc);
      setRecentTxCount(Array.isArray(sigs) ? sigs.length : 0);
    } catch {
      if (!mountedRef.current) return;
      // Set fallback values on error
      setSolBalance(prev => prev);
      setUsdcBalance(prev => prev);
    } finally {
      if (mountedRef.current) setLoading(false);
    }
  };

  useEffect(() => {
    mountedRef.current = true;
    if (connected && publicKey) {
      fetchData();
      pollingRef.current = setInterval(fetchData, 20000);
    } else {
      setSolBalance(null);
      setUsdcBalance(null);
      setRecentTxCount(null);
    }
    return () => {
      mountedRef.current = false;
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, [publicKey?.toBase58(), connected]);

  return { solBalance, usdcBalance, recentTxCount, loading, refetch: fetchData };
}
