import { Networks } from "@stellar/stellar-sdk";

export const NETWORK_PASSPHRASE = Networks.TESTNET;
export const SOROBAN_RPC_URL = "https://soroban-testnet.stellar.org";
export const HORIZON_URL = "https://horizon-testnet.stellar.org";

// Populated after `make deploy` — copy from contracts/supacoop/contract_id.txt
export const CONTRACT_ID = process.env.NEXT_PUBLIC_CONTRACT_ID ?? "";

// Token contract — set NEXT_PUBLIC_TOKEN_ID in .env.local; falls back to Circle testnet USDC
export const USDC_CONTRACT =
  process.env.NEXT_PUBLIC_TOKEN_ID ??
  "CBIELTK6YBZJU5UP2WWQEUCYKLPU6AUNZ2BQ4WWFEIE3USCIHMXQDAMA";
export const USDC_ISSUER = "GBBD47IF6LWK7P7MDEVSCWR7DPUWV3NY3DTQEVFL4NAT4AQH3ZLLFLA5";

export const STROOPS_PER_USDC = 10_000_000n;
