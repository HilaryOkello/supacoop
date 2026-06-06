# SupaCoop

Permissionless farmer cooperative platform on Stellar Soroban. Launch a coop, run member payouts, and operate mutual crop insurance — entirely onchain on testnet.

## What It Does

- Anyone can launch a farmer cooperative (no bank, no registrar)
- Buyers deposit USDC against a crop delivery batch
- Admin registers each farmer's delivery quantity
- Farmers claim their proportional share directly
- A small % of every payout auto-funds a shared insurance pool
- Farmers file crop-loss claims; admin approves → payout from pool

## Stack

| Layer | Tech |
|-------|------|
| Smart contract | Rust / Soroban SDK 25 |
| Frontend | Next.js 16, TypeScript, Tailwind, shadcn/ui |
| Wallet | Freighter browser extension |
| Network | Stellar testnet |
| Token | Testnet USDC |

No backend server. No database. All state onchain.

## Structure

```
supacoop/
├── contracts/supacoop/   # Soroban smart contract (Rust)
├── frontend/             # Next.js frontend
├── docs/                 # Architecture, contract reference, demo script
├── Makefile              # All automation
└── .env.example          # Environment variable template
```

## Quick Start

**Prerequisites:** Rust + `wasm32v1-none` target, Stellar CLI, Node.js 20+, Freighter browser extension.

```bash
# 1. Generate testnet identities and fund them
make setup

# 2. Configure environment
cp .env.example .env

# 3. Build + deploy contract
make deploy

# 4. Configure frontend
cp frontend/.env.local.example frontend/.env.local
# Open frontend/.env.local and paste the CONTRACT_ID from contracts/supacoop/contract_id.txt

# 5. Generate TypeScript bindings
make bindings

# 6. Start frontend
make frontend-dev
# → http://localhost:3000
```

## Running the frontend only

If the contract is already deployed and you have a `CONTRACT_ID`:

```bash
cd frontend
cp .env.local.example .env.local
# Set NEXT_PUBLIC_CONTRACT_ID in .env.local

npm install
npm run dev
# → http://localhost:3000
```

Install [Freighter](https://freighter.app) browser extension and switch it to **Testnet** before connecting.

## Commands

```bash
make build              # build contract WASM
make test               # build + run contract tests
make deploy             # build → upload → deploy to testnet
make bindings           # generate TS bindings from deployed contract
make invoke FN=<fn> ARGS='--arg val'  # call any contract function
make frontend-dev       # start Next.js dev server
make fund-accounts      # re-fund testnet identities (if depleted)
```

## Docs

- [Architecture](docs/ARCHITECTURE.md) — full system design
- [MVP Scope](docs/SupaCoop-MVP.md) — what's in / out of MVP
- [Contract Reference](docs/CONTRACTS.md) — functions, amounts, CLI examples
- [Demo Script](docs/DEMO.md) — step-by-step demo flow
