# CoopChain — MVP

**Stellar GIVE · Impact Studio** · *(working name)*

## What We're Building

A Soroban app where anyone can launch a farmer cooperative on Stellar — permissionless — and run member payouts plus mutual insurance, settling in testnet USDC.

- **Existing SACCOs** migrate on-chain (transparent, tamper-proof).
- **Farmers** start their own coop — no bank, no registrar, no gatekeeper.

Each coop has two modules:
1. **Payout escrow** — buyer deposits USDC against a delivery batch; each farmer claims their own share. No middleman holds cash.
2. **Insurance pool** — a small % of every payout auto-funds a shared pool; on crop loss, affected members get paid out.

## MVP Scope (Testnet)

**In:**
- Permissionless coop creation (factory)
- Join coop
- Deposit payout (buyer funds a batch)
- Register delivery (admin sets farmer shares)
- Finalize batch — locks shares, skims insurance %
- Claim payout (farmer pulls own USDC)
- File insurance claim → admin/member-vote approval → payout from pool

One Soroban contract · ~10 functions · two modules · testnet USDC.

**Out (roadmap, not now):**
- Parametric insurance (weather oracle auto-trigger)
- On-chain credit history → farmer loans
- DAO governance, local-currency FX display

## Contract Interface

```
// Factory
create_coop(name, founder, token=USDC, insurance_bps) -> coop_id
join_coop(coop_id, member)

// Payout escrow
deposit_payout(coop_id, buyer, total_usdc) -> batch_id
register_delivery(coop_id, batch_id, member, quantity)
finalize_batch(coop_id, batch_id)            // lock shares, skim insurance_bps -> pool
claim(coop_id, batch_id, member)             // farmer pulls own share

// Insurance
file_claim(coop_id, member, amount, reason) -> claim_id
approve_claim(coop_id, claim_id)             // admin or vote; pay from pool
pool_balance(coop_id)

// Views
coop_status(coop_id)
member_shares(coop_id, batch_id, member)
```

## Demo Flow

Actors: 1 buyer, 1 coop admin, 2 farmers.

1. Admin `create_coop`, two farmers `join`.
2. Buyer `deposit_payout` (e.g. 1000 USDC).
3. Admin `register_delivery` for each farmer, `finalize_batch` — insurance % skimmed to pool.
4. Farmers `claim` — USDC lands in wallets.
5. One farmer `file_claim` (crop loss) → admin `approve_claim` → payout from pool.

## Next Steps

- Lock data model + storage layout
- Split: contract build · demo data/script · frontend or CLI demo
- Target: working testnet MVP by end of Impact Studio
