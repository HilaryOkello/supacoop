import {
  Account,
  Address,
  BASE_FEE,
  Contract,
  Keypair,
  TransactionBuilder,
  nativeToScVal,
  scValToNative,
  xdr,
  rpc as SorobanRpc,
} from "@stellar/stellar-sdk";
import { CONTRACT_ID, NETWORK_PASSPHRASE, SOROBAN_RPC_URL, USDC_CONTRACT } from "./constants";
import { signXdr } from "./freighter";
import type { BatchData, BatchWithId, ClaimData, ClaimWithId, CoopData } from "./types";

const CONTRACT_ERRORS: Record<number, string> = {
  1: "Cooperative not found",
  2: "Not a member of this cooperative",
  3: "Not an admin",
  4: "Batch not finalized yet",
  5: "Already claimed",
  6: "Batch already finalized",
  7: "Insufficient pool balance",
  8: "Claim not found",
  9: "Already a member",
  10: "Claim already paid",
  11: "Batch not found",
};

function parseContractError(raw: unknown): Error {
  console.error("[contract] raw error:", raw);
  const msg = raw instanceof Error ? raw.message : String(raw);

  const codeMatch = msg.match(/Error\(Contract,\s*#(\d+)\)/);
  if (codeMatch) {
    const code = parseInt(codeMatch[1], 10);

    // Check if the error comes from our contract or an external one (e.g. token)
    const fromOurContract = msg.includes(CONTRACT_ID);
    if (fromOurContract && CONTRACT_ERRORS[code]) {
      return new Error(CONTRACT_ERRORS[code]);
    }
    // Token contract errors — most likely insufficient USDC balance or bad transfer
    if (!fromOurContract || !CONTRACT_ERRORS[code]) {
      return new Error("USDC transfer failed — check you have sufficient testnet USDC balance");
    }
  }

  if (msg.includes("Transaction failed") || msg.includes("HostError")) {
    return new Error("Transaction failed — check your wallet and try again");
  }
  return new Error("Something went wrong — please try again");
}

const server = new SorobanRpc.Server(SOROBAN_RPC_URL);

function c() {
  return new Contract(CONTRACT_ID);
}

// ── ScVal helpers ─────────────────────────────────────────────────────────────

function addressVal(addr: string) {
  return Address.fromString(addr).toScVal();
}

function u32Val(n: number) {
  return nativeToScVal(n, { type: "u32" });
}

function i128Val(n: bigint) {
  return nativeToScVal(n, { type: "i128" });
}

// ── Transaction helpers ───────────────────────────────────────────────────────

async function submitTxRaw(
  callerAddress: string,
  operation: xdr.Operation,
) {
  const account = await server.getAccount(callerAddress);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build();

  let prepared;
  try {
    prepared = await server.prepareTransaction(tx);
  } catch (e) {
    throw parseContractError(e);
  }
  const signed = await signXdr(prepared.toXDR());
  const txObj = TransactionBuilder.fromXDR(signed, NETWORK_PASSPHRASE);
  const sendResult = await server.sendTransaction(txObj);

  if (sendResult.status === "ERROR") {
    console.error("[contract] sendTransaction ERROR:", sendResult);
    throw parseContractError(JSON.stringify(sendResult));
  }

  const hash = sendResult.hash;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const status = await server.getTransaction(hash);
    if (status.status === "SUCCESS") return status;
    if (status.status === "FAILED") {
      throw parseContractError(`Transaction failed: ${hash}`);
    }
  }
  throw new Error("Transaction timed out — network may be congested");
}

async function submitTx(
  callerAddress: string,
  operation: xdr.Operation,
): Promise<string> {
  const status = await submitTxRaw(callerAddress, operation);
  return status.txHash ?? "";
}

async function submitTxWithResult<T>(
  callerAddress: string,
  operation: xdr.Operation,
): Promise<T> {
  const status = await submitTxRaw(callerAddress, operation);
  const retval = (status as SorobanRpc.Api.GetSuccessfulTransactionResponse).returnValue;
  if (!retval) throw new Error("No return value from transaction");
  return scValToNative(retval) as T;
}

async function simulateTx<T>(operation: xdr.Operation): Promise<T> {
  const dummyKeypair = Keypair.random();
  const account = new Account(dummyKeypair.publicKey(), "0");
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build();

  const result = await server.simulateTransaction(tx);
  if (SorobanRpc.Api.isSimulationError(result)) {
    throw parseContractError((result as SorobanRpc.Api.SimulateTransactionErrorResponse).error);
  }
  const retval = (result as SorobanRpc.Api.SimulateTransactionSuccessResponse)
    .result?.retval;
  if (!retval) throw new Error("No return value from simulation");
  return scValToNative(retval) as T;
}

// ── Factory ───────────────────────────────────────────────────────────────────

export async function createCoop(
  caller: string,
  name: string,
  insuranceBps: number,
): Promise<number> {
  const op = c().call(
    "create_coop",
    xdr.ScVal.scvString(name),
    addressVal(caller),
    addressVal(USDC_CONTRACT),
    u32Val(insuranceBps),
  );
  return submitTxWithResult<number>(caller, op);
}

export async function joinCoop(caller: string, coopId: number): Promise<string> {
  const op = c().call("join_coop", u32Val(coopId), addressVal(caller));
  return submitTx(caller, op);
}

// ── Payout escrow ─────────────────────────────────────────────────────────────

export async function depositPayout(
  caller: string,
  coopId: number,
  totalUsdc: bigint,
): Promise<number> {
  const op = c().call(
    "deposit_payout",
    u32Val(coopId),
    addressVal(caller),
    i128Val(totalUsdc),
  );
  return submitTxWithResult<number>(caller, op);
}

export async function registerDelivery(
  caller: string,
  coopId: number,
  batchId: number,
  member: string,
  quantity: bigint,
): Promise<string> {
  const op = c().call(
    "register_delivery",
    u32Val(coopId),
    u32Val(batchId),
    addressVal(member),
    i128Val(quantity),
  );
  return submitTx(caller, op);
}

export async function finalizeBatch(
  caller: string,
  coopId: number,
  batchId: number,
): Promise<string> {
  const op = c().call("finalize_batch", u32Val(coopId), u32Val(batchId));
  return submitTx(caller, op);
}

export async function claim(
  caller: string,
  coopId: number,
  batchId: number,
): Promise<string> {
  const op = c().call(
    "claim",
    u32Val(coopId),
    u32Val(batchId),
    addressVal(caller),
  );
  return submitTx(caller, op);
}

// ── Insurance ─────────────────────────────────────────────────────────────────

export async function fileClaim(
  caller: string,
  coopId: number,
  amount: bigint,
  reason: string,
): Promise<number> {
  const op = c().call(
    "file_claim",
    u32Val(coopId),
    addressVal(caller),
    i128Val(amount),
    xdr.ScVal.scvString(reason),
  );
  return submitTxWithResult<number>(caller, op);
}

export async function approveClaim(
  caller: string,
  coopId: number,
  claimId: number,
): Promise<string> {
  const op = c().call("approve_claim", u32Val(coopId), u32Val(claimId));
  return submitTx(caller, op);
}

// ── Views ─────────────────────────────────────────────────────────────────────

export async function getCoopStatus(coopId: number): Promise<CoopData> {
  return simulateTx<CoopData>(c().call("coop_status", u32Val(coopId)));
}

export async function getMemberShares(
  coopId: number,
  batchId: number,
  member: string,
): Promise<bigint> {
  return simulateTx<bigint>(
    c().call("member_shares", u32Val(coopId), u32Val(batchId), addressVal(member)),
  );
}

export async function getPoolBalance(coopId: number): Promise<bigint> {
  return simulateTx<bigint>(c().call("pool_balance", u32Val(coopId)));
}

// Iterate coop IDs until CoopNotFound — no on-chain count view exposed
export async function getCoopCount(): Promise<number> {
  let count = 0;
  while (true) {
    try {
      await getCoopStatus(count);
      count++;
    } catch {
      break;
    }
  }
  return count;
}

export async function getMembers(coopId: number): Promise<string[]> {
  const result = await simulateTx<unknown[]>(
    c().call("get_members", u32Val(coopId)),
  );
  return result.map((v) => String(v));
}

export async function getBatches(coopId: number): Promise<BatchWithId[]> {
  const batches: BatchWithId[] = [];
  let id = 0;
  while (true) {
    try {
      const batch = await simulateTx<BatchData>(
        c().call("batch_status", u32Val(coopId), u32Val(id)),
      );
      batches.push({ ...batch, id });
      id++;
    } catch {
      break;
    }
  }
  return batches;
}

export async function getClaims(coopId: number): Promise<ClaimWithId[]> {
  const result = await simulateTx<ClaimData[]>(
    c().call("get_claims", u32Val(coopId)),
  );
  return result.map((claim, id) => ({ ...claim, id }));
}

// ── Utils ─────────────────────────────────────────────────────────────────────

export function usdcToStroops(usdc: number): bigint {
  return BigInt(Math.round(usdc * 10_000_000));
}

export function stroopsToUsdc(stroops: bigint): string {
  return (Number(stroops) / 10_000_000).toFixed(2);
}
