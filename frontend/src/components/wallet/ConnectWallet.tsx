"use client";

import { useWallet } from "./WalletProvider";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";

export function ConnectWallet() {
  const { address, connected, connecting, connect, disconnect } = useWallet();

  if (connected && address) {
    return (
      <div className="flex items-center gap-2">
        <span className="label-caps hidden sm:block">{truncateAddress(address)}</span>
        <Button
          variant="outline"
          size="sm"
          onClick={disconnect}
          className="border-destructive text-destructive hover:bg-destructive hover:text-white"
        >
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
