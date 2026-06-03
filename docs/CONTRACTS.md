# SupaCoop — Contract Reference

## Deployment

```bash
make setup          # generate + fund testnet identities
make deploy         # build → upload → deploy → saves contract_id.txt
make bindings       # generate TypeScript bindings into frontend/src/lib/bindings/
```

## Contract ID

After `make deploy`, the contract ID is saved to `contracts/supacoop/contract_id.txt` and logged to `contracts/supacoop/deploy.log`.

Copy the value into `frontend/.env.local` as `NEXT_PUBLIC_CONTRACT_ID`.

## Invoking Functions via CLI

```bash
# Create a coop
make invoke FN=create_coop ARGS='--name "Maize Co-op" --founder $(shell stellar keys address admin) --token CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA --insurance_bps 500'

# Join coop (member = farmer1 address)
make invoke FN=join_coop ARGS='--coop_id 0 --member $(shell stellar keys address farmer1)'

# Deposit payout (buyer sends 1000 USDC = 10_000_000 stroops)
make invoke FN=deposit_payout ARGS='--coop_id 0 --buyer $(shell stellar keys address buyer) --total_usdc 10000000'

# Register delivery
make invoke FN=register_delivery ARGS='--coop_id 0 --batch_id 0 --member $(shell stellar keys address farmer1) --quantity 60'

# Finalize batch
make invoke FN=finalize_batch ARGS='--coop_id 0 --batch_id 0'

# Farmer claims share
make invoke FN=claim ARGS='--coop_id 0 --batch_id 0 --member $(shell stellar keys address farmer1)'

# File insurance claim
make invoke FN=file_claim ARGS='--coop_id 0 --member $(shell stellar keys address farmer1) --amount 2000000 --reason "crop loss - flood"'

# Approve claim
make invoke FN=approve_claim ARGS='--coop_id 0 --claim_id 0'

# Read pool balance
make invoke FN=pool_balance ARGS='--coop_id 0'
```

## Testnet USDC

- **Contract:** `CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA`
- **Issuer:** `GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5`
- Add trustline in Freighter: Settings → Add Asset → paste contract address
- Faucet: https://testnet-faucet.walet.app or use Stellar Laboratory

## Amounts

All USDC amounts are in **stroops** (1 USDC = 10,000,000 stroops).

| USDC | Stroops |
|------|---------|
| 1 | 10,000,000 |
| 10 | 100,000,000 |
| 100 | 1,000,000,000 |
| 1,000 | 10,000,000,000 |

## Insurance BPS

`insurance_bps` is basis points. 500 = 5%, 1000 = 10%.
