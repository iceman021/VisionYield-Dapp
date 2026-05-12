# VisionYield

> A DeFi circuit breaker for revenge trading on Solana.

---

## The Problem

Revenge trading — the impulse to re-enter the market emotionally after a loss — is one of the most common ways retail traders destroy their portfolios. Willpower alone isn't enough. VisionYield adds structural friction at exactly the right moment.

---

## What VisionYield Does

VisionYield monitors live market stress in real time and, when conditions turn dangerous, prompts the user to lock their USDC into a yield-bearing Kamino vault. Capital goes out of reach. The trader steps away. The yield keeps running.

**The core insight:** the best trade is sometimes the one you didn't make.

---

## Features

- **Live Radar** — real-time Market Stress Score calculated from SOL, JUP, and BONK data
- **Custom Thresholds** — users set their own risk tolerance level
- **3-Stage Warning System** — escalating alerts before a forced recovery prompt
- **Kamino Vault Lock** — USDC locked with selectable vault, duration, and amount
- **Recovery Timer** — countdown with live APY tracking and break extension option
- **Session History** — full log of every recovery session, capital deployed, and yield earned
- **X Share Integration** — users can share their discipline moment on X, creating a viral loop

---

## Tech Stack

| Layer | Provider | Role |
|---|---|---|
| Market Intelligence | [Birdeye](https://birdeye.so) | Real-time token price & stress data |
| Yield / Vault | [Kamino Finance](https://kamino.finance) | USDC vault locking + APY |
| Wallet / RPC | [QuickNode](https://quicknode.com) | Live wallet balance & Solana RPC |
| Chain | Solana | Fast, low-cost settlement |

---

## Demo

📹 [Watch the demo on Loom](#) *www.loom.com/share/85c380c91cef435493923f2fe32f5048*

🌐 [Live App](#) *eitherway.ai/shared/bb1a4eb6f5430f9d43d0aea626b1c7df05fd07607cdd2a0e17b5e4a9ed20eb18*

---

## How It Works

1. Open VisionYield and connect your Solana wallet
2. Set your personal Market Stress threshold
3. Live Radar monitors SOL, JUP, and BONK in real time
4. When stress crosses your threshold, a 3-stage warning fires
5. Choose a Kamino vault, lock duration, and USDC amount
6. Capital is locked — you step away while yield accrues
7. Timer counts down; extend if needed or let it expire
8. Review your Session History to track discipline over time

---

## Partner Integrations

### Birdeye
Powers the Market Intelligence layer. Birdeye's real-time price API feeds the Market Stress Score, aggregating data from SOL, JUP, and BONK to detect when market conditions become high-risk. Without Birdeye, VisionYield cannot detect the emotional trigger moments the product is designed to interrupt.

### Kamino Finance
Handles the vault lock mechanism — the core feature that separates VisionYield from a simple alert app. When a user initiates a recovery break, USDC is deposited into a Kamino lending vault. The user cannot access it during the break period, but it earns yield the entire time. Kamino's composable vault architecture makes this possible without custodial risk.

### QuickNode
Provides the Solana RPC layer that keeps wallet data live and responsive. QuickNode is used to fetch real wallet balances before any lock transaction, ensuring users cannot attempt to lock more than they hold. It also powers the real-time transaction confirmation flow during vault deposits.

---

## Getting Started

```bash
git clone https://github.com/your-username/visionyield.git
cd visionyield
npm install
npm run dev
```

> Requires a Solana wallet (Phantom, Backpack, or Solflare) and USDC on Solana mainnet.

---

## Screenshots



---

## Built at

This project was built for the **Eitherway Track — Frontier Hackathon** hackathon. 
---

## License

MIT
