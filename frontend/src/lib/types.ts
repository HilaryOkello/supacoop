// TypeScript mirrors of Soroban contract types (contracts/supacoop/src/types.rs)

export interface CoopData {
  name: string;
  admin: string;
  token: string;
  insurance_bps: number;
  active: boolean;
}

export interface BatchData {
  coop_id: number;
  total_usdc: bigint;
  buyer: string;
  finalized: boolean;
  insurance_paid: bigint;
}

export interface ClaimData {
  coop_id: number;
  member: string;
  amount: bigint;
  reason: string;
  approved: boolean;
  paid: boolean;
}

// UI-only helpers

export interface CoopWithId extends CoopData {
  id: number;
}

export interface BatchWithId extends BatchData {
  id: number;
}

export interface ClaimWithId extends ClaimData {
  id: number;
}
