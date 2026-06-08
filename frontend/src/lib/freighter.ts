import {
  getAddress,
  isConnected,
  requestAccess,
  signTransaction,
} from "@stellar/freighter-api";
import { NETWORK_PASSPHRASE } from "./constants";

export async function connectWallet(): Promise<string> {
  const connected = await isConnected();
  if (!connected) {
    throw new Error("Freighter not installed. Install it at freighter.app.");
  }
  const accessResult = await requestAccess();
  if (accessResult.error) {
    throw new Error(accessResult.error);
  }
  return getAddressOrThrow();
}

export async function getAddressOrThrow(): Promise<string> {
  const result = await getAddress();
  if (result.error) {
    throw new Error(result.error);
  }
  return result.address;
}

function extractFreighterError(err: unknown): string {
  if (!err) return "";
  if (err instanceof Error) return err.message;
  if (typeof err === "string") return err;
  return (err as { message?: string }).message ?? "Freighter error";
}

export async function signXdr(xdr: string): Promise<string> {
  let result = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE });

  // Freighter requires per-account dapp authorization. If this account hasn't
  // connected to the dapp yet, request access once and retry.
  if (extractFreighterError(result.error).toLowerCase().includes("not currently connected")) {
    const access = await requestAccess();
    if (access.error) throw new Error(access.error);
    result = await signTransaction(xdr, { networkPassphrase: NETWORK_PASSPHRASE });
  }

  if (result.error) {
    const msg = extractFreighterError(result.error);
    if (msg.toLowerCase().includes("cancel") || msg.toLowerCase().includes("declined") || msg.toLowerCase().includes("rejected")) {
      throw new Error("Transaction cancelled");
    }
    throw new Error(msg);
  }
  return result.signedTxXdr;
}

export function truncateAddress(address: string): string {
  if (!address) return "";
  return `${address.slice(0, 4)}…${address.slice(-4)}`;
}
