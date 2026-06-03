# SupaCoop — Demo Script

Full end-to-end demo flow on Stellar testnet.

## Actors

| Role | Identity | Purpose |
|------|----------|---------|
| Admin | `admin` key | Creates coop, registers deliveries, approves claims |
| Buyer | `buyer` key | Deposits USDC for a crop batch |
| Farmer 1 | `farmer1` key | Coop member, claims share |
| Farmer 2 | `farmer2` key | Coop member, files insurance claim |

## Setup (once)

```bash
make setup          # generates identities, funds them, installs frontend
cp .env.example .env
make deploy         # deploys contract, saves contract_id.txt
cp frontend/.env.local.example frontend/.env.local
# paste CONTRACT_ID from contracts/supacoop/contract_id.txt into frontend/.env.local
make bindings       # generates TypeScript bindings
make frontend-dev   # start frontend at http://localhost:3000
```

## Demo Flow

### Step 1 — Create Coop

Admin creates "Maize Co-op" with 5% insurance.

```bash
make invoke FN=create_coop ARGS='--name "Maize Co-op" --founder <admin_address> --token <usdc_contract> --insurance_bps 500'
# Returns: coop_id = 0
```

### Step 2 — Farmers Join

```bash
make invoke FN=join_coop ARGS='--coop_id 0 --member <farmer1_address>'
make invoke FN=join_coop ARGS='--coop_id 0 --member <farmer2_address>'
```

### Step 3 — Buyer Deposits Payout

Buyer sends 1,000 USDC (10,000,000,000 stroops) for a maize delivery batch.

```bash
make invoke FN=deposit_payout ARGS='--coop_id 0 --buyer <buyer_address> --total_usdc 10000000000'
# Returns: batch_id = 0
```

### Step 4 — Admin Registers Delivery & Finalizes

Farmer 1 delivered 600kg, Farmer 2 delivered 400kg.

```bash
make invoke FN=register_delivery ARGS='--coop_id 0 --batch_id 0 --member <farmer1_address> --quantity 600'
make invoke FN=register_delivery ARGS='--coop_id 0 --batch_id 0 --member <farmer2_address> --quantity 400'
make invoke FN=finalize_batch ARGS='--coop_id 0 --batch_id 0'
# Insurance: 50 USDC → pool. Farmer1: 570 USDC. Farmer2: 380 USDC.
```

### Step 5 — Farmers Claim

```bash
make invoke FN=claim ARGS='--coop_id 0 --batch_id 0 --member <farmer1_address>'
# Farmer1 receives 570 USDC
make invoke FN=claim ARGS='--coop_id 0 --batch_id 0 --member <farmer2_address>'
# Farmer2 receives 380 USDC
```

### Step 6 — Insurance Claim

Farmer 2 lost their next crop to flooding.

```bash
make invoke FN=file_claim ARGS='--coop_id 0 --member <farmer2_address> --amount 200000000 --reason "flood damage - 2 acres"'
# Returns: claim_id = 0

make invoke FN=approve_claim ARGS='--coop_id 0 --claim_id 0'
# Farmer2 receives 20 USDC from pool
```

### Step 7 — Check Pool Balance

```bash
make invoke FN=pool_balance ARGS='--coop_id 0'
# Remaining pool: 50 USDC - 20 USDC = 30 USDC
```

## Expected Amounts

Starting with 1,000 USDC:

| Flow | Amount |
|------|--------|
| Buyer deposits | 1,000 USDC |
| Insurance skimmed (5%) | 50 USDC → pool |
| Farmer 1 share (60%) | 570 USDC |
| Farmer 2 share (40%) | 380 USDC |
| Farmer 2 insurance claim | 20 USDC from pool |
| Remaining pool | 30 USDC |
