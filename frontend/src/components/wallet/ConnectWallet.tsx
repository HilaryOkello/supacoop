"use client";

import { useWallet } from "./WalletProvider";
import { truncateAddress } from "@/lib/freighter";
import { Button } from "@/components/ui/button";

export function ConnectWallet() {
  const { address, connected, connecting, connect, disconnect } = useWallet();

  if (connected && address) {
    return (
      <div className="flex items-center gap-3">
        <span className="label-caps text-muted-foreground">
          {truncateAddress(address)}
        </span>
        <Button
          variant="ghost"
          size="sm"
          onClick={disconnect}
          className="label-caps text-muted-foreground hover:text-foreground"
        >
          Disconnect
        </Button>
      </div>
    );
  }

  return (
    <Button
      onClick={connect}
      disabled={connecting}
      className="label-caps bg-primary text-primary-foreground hover:bg-primary/90"
    >
      {connecting ? "Connecting…" : "Connect Wallet"}
    </Button>
  );
}
