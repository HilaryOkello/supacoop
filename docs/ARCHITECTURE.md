# SupaCoop — MVP Architecture

## Summary

SupaCoop is a permissionless farmer cooperative platform on Stellar Soroban (testnet). Any user with a Freighter wallet can launch a cooperative, run member payouts, and operate mutual crop insurance — entirely onchain, no server, no database. All state lives in Soroban contract storage. Frontend is Next.js + shadcn/ui connecting directly to the contract via Stellar SDK and Freighter wallet.

**2-day sprint. 1 developer. Testnet only.**

---

## Stack

| Layer | Choice | Reason |
|-------|--------|--------|
| Smart contract | Rust / Soroban SDK | Only option for Stellar smart contracts |
| Frontend | Next.js 14 (App Router) + TypeScript | Fast setup, good DX |
| Component library | **shadcn/ui** + Tailwind CSS | Copy-paste components, no install bloat, already Tailwind-native |
| Wallet | Freighter browser extension | Standard Stellar wallet, has JS SDK |
| Blockchain | Stellar testnet | Free, fast, no real money |
| Token | Testnet USDC (Circle's testnet asset) | Realistic demo, free faucet |
| Contract interaction | `@stellar/stellar-sdk` + `@stellar/freighter-api` | Official libraries |

No backend server. No database. No auth system. Freighter wallet = identity.

---

## Project Structure

```
supacoop/
├── contract/                    # Soroban smart contract (Rust)
│   ├── Cargo.toml
│   ├── src/
│   │   ├── lib.rs               # Contract entry point + function exports
│   │   ├── storage.rs           # Storage keys, read/write helpers
│   │   ├── types.rs             # Data structs (Coop, Batch, Claim)
│   │   ├── payout.rs            # Payout escrow module
│   │   ├── insurance.rs         # Insurance pool module
│   │   └── error.rs             # ContractError enum
│   └── tests/
│       └── integration.rs       # Soroban testenv tests
│
├── frontend/                    # Next.js app
│   ├── package.json
│   ├── tailwind.config.ts
│   ├── src/
│   │   ├── app/
│   │   │   ├── layout.tsx
│   │   │   ├── page.tsx                    # Landing / coop list
│   │   │   ├── coop/
│   │   │   │   ├── new/page.tsx            # Create coop
│   │   │   │   └── [id]/
│   │   │   │       ├── page.tsx            # Coop dashboard
│   │   │   │       ├── batch/
│   │   │   │       │   └── [batchId]/page.tsx   # Batch detail + claims
│   │   │   │       └── insurance/page.tsx  # Insurance pool + claims
│   │   │   └── demo/page.tsx               # Guided demo flow
│   │   ├── components/
│   │   │   ├── ui/                         # shadcn/ui primitives
│   │   │   ├── wallet/
│   │   │   │   ├── ConnectWallet.tsx
│   │   │   │   └── WalletProvider.tsx      # Context: address, sign fn
│   │   │   ├── coop/
│   │   │   │   ├── CreateCoopForm.tsx
│   │   │   │   ├── CoopCard.tsx
│   │   │   │   ├── MemberList.tsx
│   │   │   │   └── JoinCoopButton.tsx
│   │   │   ├── batch/
│   │   │   │   ├── DepositPayoutForm.tsx
│   │   │   │   ├── RegisterDeliveryForm.tsx
│   │   │   │   ├── BatchCard.tsx
│   │   │   │   └── ClaimButton.tsx
│   │   │   └── insurance/
│   │   │       ├── PoolBalance.tsx
│   │   │       ├── FileClaimForm.tsx
│   │   │       └── ClaimApprovalCard.tsx
│   │   ├── lib/
│   │   │   ├── contract.ts         # All contract call functions
│   │   │   ├── freighter.ts        # Wallet connect + sign helpers
│   │   │   ├── constants.ts        # Contract ID, network passphrase, USDC asset
│   │   │   └── types.ts            # TypeScript mirrors of contract types
│   │   └── hooks/
│   │       ├── useWallet.ts
│   │       ├── useCoop.ts
│   │       └── useBatch.ts
│
├── SupaCoop-MVP.md
├── ARCHITECTURE.md              # This file
└── README.md
```

---

## Contract Architecture

### Storage Layout

Soroban uses key-value storage. All keys defined in `storage.rs`:

```rust
pub enum DataKey {
    // Global
    CoopCount,                          // u32 — total coops created

    // Per-coop (keyed by coop_id: u32)
    Coop(u32),                          // CoopData struct
    Members(u32),                       // Vec<Address>
    BatchCount(u32),                    // u32 — batches in this coop
    InsurancePool(u32),                 // i128 — USDC stroops in pool

    // Per-batch (keyed by (coop_id, batch_id))
    Batch(u32, u32),                    // BatchData struct
    Delivery(u32, u32, Address),        // i128 — member's quantity in batch
    Claimed(u32, u32, Address),         // bool — has member claimed?

    // Per-claim (keyed by (coop_id, claim_id))
    ClaimCount(u32),                    // u32
    Claim(u32, u32),                    // ClaimData struct
}
```

### Data Types (`types.rs`)

```rust
#[contracttype]
pub struct CoopData {
    pub name:           String,
    pub admin:          Address,
    pub token:          Address,        // testnet USDC contract
    pub insurance_bps:  u32,            // e.g. 500 = 5%
    pub active:         bool,
}

#[contracttype]
pub struct BatchData {
    pub coop_id:        u32,
    pub total_usdc:     i128,           // in stroops (1 USDC = 10_000_000)
    pub buyer:          Address,
    pub finalized:      bool,
    pub insurance_paid: i128,           // amount skimmed to pool
}

#[contracttype]
pub struct ClaimData {
    pub coop_id:    u32,
    pub member:     Address,
    pub amount:     i128,
    pub reason:     String,
    pub approved:   bool,
    pub paid:       bool,
}
```

### Error Handling (`error.rs`)

```rust
#[contracterror]
#[derive(Copy, Clone)]
pub enum ContractError {
    CoopNotFound        = 1,
    NotMember           = 2,
    NotAdmin            = 3,
    BatchNotFinalized   = 4,
    AlreadyClaimed      = 5,
    BatchAlreadyFinal   = 6,
    InsufficientPool    = 7,
    ClaimNotFound       = 8,
    AlreadyMember       = 9,
    ClaimAlreadyPaid    = 10,
}
```

### Contract Functions (`lib.rs`)

```rust
pub fn create_coop(env, name: String, founder: Address, token: Address, insurance_bps: u32) -> u32
pub fn join_coop(env, coop_id: u32, member: Address)
pub fn deposit_payout(env, coop_id: u32, buyer: Address, total_usdc: i128) -> u32
pub fn register_delivery(env, coop_id: u32, batch_id: u32, member: Address, quantity: i128)
pub fn finalize_batch(env, coop_id: u32, batch_id: u32)
pub fn claim(env, coop_id: u32, batch_id: u32, member: Address)
pub fn file_claim(env, coop_id: u32, member: Address, amount: i128, reason: String) -> u32
pub fn approve_claim(env, coop_id: u32, claim_id: u32)
pub fn pool_balance(env, coop_id: u32) -> i128
pub fn coop_status(env, coop_id: u32) -> CoopData
pub fn member_shares(env, coop_id: u32, batch_id: u32, member: Address) -> i128
```

**Auth pattern:**
- `founder`/`member`/`buyer` calls require `address.require_auth()` — Freighter prompts user to sign
- Admin-only functions (`register_delivery`, `finalize_batch`, `approve_claim`) check `coop.admin == caller` then `caller.require_auth()`

**Payout math (finalize_batch):**
```
insurance_cut = total_usdc * insurance_bps / 10_000
distributable = total_usdc - insurance_cut
each_farmer_share = distributable * farmer_quantity / total_quantity
```
Shares stored per member. Insurance added to `InsurancePool(coop_id)`.

---

## Frontend Architecture

### Component Library: shadcn/ui

**Why shadcn/ui over Chakra/MUI:**
- Zero runtime overhead — components are copied into `/src/components/ui/`, no heavy dep
- Tailwind-native — same styling system throughout
- Radix UI primitives under the hood — accessible for free
- `npx shadcn@latest add button card form input badge` — instant
- Better DX for 2-day sprint: no theme provider setup, no CSS-in-JS

**Components used:** `Button`, `Card`, `Form`, `Input`, `Badge`, `Dialog`, `Table`, `Separator`, `Skeleton`, `Alert`

### Wallet Integration (`lib/freighter.ts`)

```typescript
import {
  getPublicKey,
  signTransaction,
  isConnected,
  requestAccess,
} from "@stellar/freighter-api";

export async function connectWallet(): Promise<string> {
  if (!(await isConnected())) throw new Error("Freighter not installed");
  await requestAccess();
  return getPublicKey();
}

export async function signXdr(xdr: string, networkPassphrase: string): Promise<string> {
  return signTransaction(xdr, { networkPassphrase });
}
```

### Contract Calls (`lib/contract.ts`)

Pattern for every contract call:
1. Build `SorobanClient.Contract` instance with `CONTRACT_ID`
2. Call `.call(fnName, ...args)` to simulate (read) or build tx (write)
3. For writes: assemble tx → sign with Freighter → submit to RPC

```typescript
import * as StellarSdk from "@stellar/stellar-sdk";

const server = new StellarSdk.SorobanRpc.Server(SOROBAN_RPC_URL);
const contract = new StellarSdk.Contract(CONTRACT_ID);

// Example write
export async function createCoop(
  name: string,
  founderAddress: string,
  insuranceBps: number
): Promise<string> {
  const account = await server.getAccount(founderAddress);
  const tx = new StellarSdk.TransactionBuilder(account, {
    fee: StellarSdk.BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(
      contract.call(
        "create_coop",
        StellarSdk.xdr.ScVal.scvString(name),
        StellarSdk.Address.fromString(founderAddress).toScVal(),
        StellarSdk.Address.fromString(USDC_CONTRACT).toScVal(),
        StellarSdk.nativeToScVal(insuranceBps, { type: "u32" })
      )
    )
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  const signed = await signXdr(prepared.toXDR(), NETWORK_PASSPHRASE);
  const result = await server.sendTransaction(
    StellarSdk.TransactionBuilder.fromXDR(signed, NETWORK_PASSPHRASE)
  );
  // poll result.hash until status != PENDING
  return result.hash;
}

// Read (simulate only, no wallet needed)
export async function getCoopStatus(coopId: number): Promise<CoopData> {
  const result = await server.simulateTransaction(/* ... */);
  return scValToNative(result.result.retval) as CoopData;
}
```

### State Management

No Redux / Zustand. Keep it simple:
- `WalletProvider` (React Context) — address, connected bool, sign function
- `useCoop(coopId)` — SWR or `useEffect` fetch from contract read calls
- `useBatch(coopId, batchId)` — same pattern
- Local `useState` for form state, toast notifications for tx results

### Pages

| Route | Purpose | Who sees it |
|-------|---------|------------|
| `/` | List all coops + "Create Coop" CTA | Public |
| `/coop/new` | CreateCoopForm | Freighter connected |
| `/coop/[id]` | Dashboard: members, batches, pool balance | Public (read) |
| `/coop/[id]/batch/[batchId]` | Batch detail: deliveries, claim button | Members |
| `/coop/[id]/insurance` | Pool balance, pending claims, approve/file | Members/Admin |
| `/demo` | Guided walkthrough of full demo flow | Public |

### Key UI Flows

**Create Coop:**
```
ConnectWallet → fill CreateCoopForm (name, insurance%) 
→ call createCoop() → Freighter popup → sign → poll tx → redirect /coop/[id]
```

**Claim Payout:**
```
/coop/[id]/batch/[batchId] → ClaimButton (shows share amount) 
→ call claim() → Freighter popup → sign → success toast → update balance
```

**File Insurance Claim:**
```
/coop/[id]/insurance → FileClaimForm (amount, reason) 
→ call fileClaim() → Freighter popup → sign → claim appears pending
→ Admin sees it → ApproveButton → approveClaim() → farmer gets paid
```

---

## Constants (`lib/constants.ts`)

```typescript
export const CONTRACT_ID = "C..."; // deployed after Day 1
export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const SOROBAN_RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";
export const USDC_CONTRACT = "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA"; // testnet USDC
export const USDC_ASSET = new Asset(
  "USDC",
  "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5" // testnet issuer
);
```

---

## Testnet USDC Setup

1. Freighter → switch to Testnet
2. Friendbot fund: `https://friendbot.stellar.org?addr=<address>` (XLM for fees)
3. Add USDC trustline via Freighter UI or SDK
4. Testnet USDC faucet: `https://testnet-faucet.walet.app` or use `stellar laboratory`
5. Contract must hold trustline for USDC to transfer it — handled in `create_coop` init

---

## Day 1 / Day 2 Sprint Plan

### Day 1 — Contract (6–8 hours)

| Time | Task |
|------|------|
| 0–1h | `cargo generate --git https://github.com/stellar/soroban-template` → scaffold |
| 1–2h | `types.rs` + `storage.rs` — all structs and storage helpers |
| 2–4h | `payout.rs` — create_coop, join, deposit, register, finalize, claim |
| 4–5h | `insurance.rs` — file_claim, approve_claim, pool_balance |
| 5–6h | `lib.rs` — wire all functions, auth checks |
| 6–7h | `tests/integration.rs` — full demo flow in Soroban testenv |
| 7–8h | `soroban contract deploy --network testnet` → get CONTRACT_ID |

**Day 1 done:** Working contract on testnet. Run demo flow via CLI.

### Day 2 — Frontend (6–8 hours)

| Time | Task |
|------|------|
| 0–1h | `npx create-next-app@latest frontend --typescript --tailwind` + shadcn init + `npx shadcn@latest add button card form input badge dialog table skeleton alert` |
| 1–2h | `lib/constants.ts` + `lib/freighter.ts` + `WalletProvider` + `ConnectWallet` component |
| 2–3h | `lib/contract.ts` — all contract call wrappers |
| 3–5h | Core pages: `/`, `/coop/new`, `/coop/[id]` |
| 5–6h | Batch flow: deposit, register delivery, finalize, claim |
| 6–7h | Insurance flow: file claim, approve, pool balance |
| 7–8h | `/demo` guided page + polish + test full flow in browser |

**Day 2 done:** Full browser demo. Buyer, admin, 2 farmers, insurance claim end-to-end.

---

## Key Dependencies

### Contract (Cargo.toml)

```toml
[dependencies]
soroban-sdk = "21.0.0"

[dev-dependencies]
soroban-sdk = { version = "21.0.0", features = ["testutils"] }
```

### Frontend (package.json)

```json
{
  "dependencies": {
    "next": "14.x",
    "react": "18.x",
    "@stellar/stellar-sdk": "12.x",
    "@stellar/freighter-api": "3.x",
    "tailwindcss": "3.x",
    "class-variance-authority": "latest",
    "clsx": "latest",
    "lucide-react": "latest",
    "radix-ui": "(via shadcn)"
  }
}
```

---

## System Flow

```mermaid
sequenceDiagram
    actor Admin
    actor Buyer
    actor Farmer
    participant Freighter
    participant Frontend
    participant Soroban

    Admin->>Frontend: create_coop(name, 5%)
    Frontend->>Freighter: sign tx
    Freighter-->>Frontend: signed XDR
    Frontend->>Soroban: submit → CoopData stored

    Admin->>Frontend: join_coop (2 farmers)
    Frontend->>Soroban: members stored

    Buyer->>Frontend: deposit_payout(1000 USDC)
    Frontend->>Freighter: sign USDC transfer + call
    Soroban->>Soroban: USDC transfer in, BatchData stored

    Admin->>Frontend: register_delivery(farmer1=60, farmer2=40)
    Admin->>Frontend: finalize_batch
    Soroban->>Soroban: 950 USDC distributable, 50 → InsurancePool

    Farmer->>Frontend: claim()
    Frontend->>Freighter: sign
    Soroban->>Farmer: USDC transfer out (570 / 380)

    Farmer->>Frontend: file_claim(200 USDC, "crop loss")
    Soroban->>Soroban: ClaimData stored pending

    Admin->>Frontend: approve_claim(claim_id)
    Soroban->>Farmer: USDC from pool
```

---

## Security Notes (Testnet MVP — minimal surface)

- No real money — all testnet. No security audit needed for MVP.
- All auth via `require_auth()` — Soroban enforces this at protocol level.
- Admin-only functions check `env.current_contract_address()` pattern — only the stored admin can call.
- Frontend never holds private keys — Freighter signs everything.
- No API keys, no secrets, no `.env` needed beyond public RPC URLs.

---

## Open Questions / Post-MVP

1. **Multi-admin / DAO voting** — `approve_claim` is single-admin. Could add member vote threshold.
2. **Parametric insurance** — weather oracle auto-trigger instead of manual admin approval.
3. **Batch delivery ratios** — current design uses raw quantity; could weight by crop type.
4. **Freighter mobile** — browser extension only. Mobile users blocked until Lobstr/XBULL integration.
5. **Contract upgradeability** — Soroban contracts not upgradeable by default. For MVP: redeploy if bugs found.
