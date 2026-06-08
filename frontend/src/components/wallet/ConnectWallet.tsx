"use client";

import Link from "next/link";
import { useWallet } from "./WalletProvider";
import { Button } from "@/components/ui/button";

function shortAddress(addr: string) {
  return `${addr.slice(0, 4)}…${addr.slice(-4)}`;
}

export function ConnectWallet() {
  const { address, connected, connecting, connect, disconnect } = useWallet();

  if (connected && address) {
    return (
      <div className="flex items-center gap-2">
        {/* Address pill — links to /me profile */}
        <Link href="/me" className="label-caps text-foreground bg-muted px-2 py-1 rounded-sm text-[10px] tracking-wider hover:bg-primary/10 hover:text-primary transition-colors">
          <span className="sm:hidden">{shortAddress(address)}</span>
          <span className="hidden sm:inline">{shortAddress(address)}</span>
        </Link>
        <Button
          variant="outline"
          size="sm"
          onClick={disconnect}
          className="border-destructive text-destructive hover:bg-destructive hover:text-white"
        >
          <span className="sm:hidden">✕</span>
          <span className="hidden sm:inline">Disconnect</span>
        </Button>
      </div>
    );
  }

  return (
    <Button size="sm" onClick={connect} disabled={connecting}>
      <span className="sm:hidden">Connect</span>
      <span className="hidden sm:inline">{connecting ? "Connecting…" : "Connect Wallet"}</span>
    </Button>
  );
}
