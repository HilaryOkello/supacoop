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
import type { CoopData } from "./types";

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

async function submitTx(
  callerAddress: string,
  operation: xdr.Operation,
): Promise<string> {
  const account = await server.getAccount(callerAddress);
  const tx = new TransactionBuilder(account, {
    fee: BASE_FEE,
    networkPassphrase: NETWORK_PASSPHRASE,
  })
    .addOperation(operation)
    .setTimeout(30)
    .build();

  const prepared = await server.prepareTransaction(tx);
  const signed = await signXdr(prepared.toXDR());
  const txObj = TransactionBuilder.fromXDR(signed, NETWORK_PASSPHRASE);
  const sendResult = await server.sendTransaction(txObj);

  if (sendResult.status === "ERROR") {
    throw new Error(`Transaction failed: ${JSON.stringify(sendResult)}`);
  }

  const hash = sendResult.hash;
  for (let i = 0; i < 20; i++) {
    await new Promise((r) => setTimeout(r, 1500));
    const status = await server.getTransaction(hash);
    if (status.status === "SUCCESS") return hash;
    if (status.status === "FAILED") {
      throw new Error(`Transaction failed: ${hash}`);
    }
  }
  throw new Error(`Transaction timed out: ${hash}`);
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
    throw new Error(`Simulation failed: ${(result as SorobanRpc.Api.SimulateTransactionErrorResponse).error}`);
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
): Promise<string> {
  const op = c().call(
    "create_coop",
    xdr.ScVal.scvString(name),
    addressVal(caller),
    addressVal(USDC_CONTRACT),
    u32Val(insuranceBps),
  );
  return submitTx(caller, op);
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
): Promise<string> {
  const op = c().call(
    "deposit_payout",
    u32Val(coopId),
    addressVal(caller),
    i128Val(totalUsdc),
  );
  return submitTx(caller, op);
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
): Promise<string> {
  const op = c().call(
    "file_claim",
    u32Val(coopId),
    addressVal(caller),
    i128Val(amount),
    xdr.ScVal.scvString(reason),
  );
  return submitTx(caller, op);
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

// ── Utils ─────────────────────────────────────────────────────────────────────

export function usdcToStroops(usdc: number): bigint {
  return BigInt(Math.round(usdc * 10_000_000));
}

export function stroopsToUsdc(stroops: bigint): string {
  return (Number(stroops) / 10_000_000).toFixed(2);
}
