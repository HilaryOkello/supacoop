"use client";

import { useWallet } from "./WalletProvider";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";

export function ConnectWallet() {
  const { address, connected, connecting, connect, disconnect } = useWallet();

  if (connected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="label-caps">{truncateAddress(address)}</span>
        <Button variant="ghost" size="sm" onClick={disconnect}>
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <Button size="sm" onClick={connect} disabled={connecting}>
      {connecting ? "Connecting…" : "Connect Wallet"}
    </Button>
  );
}
