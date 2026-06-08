"use client";

import { useState } from "react";
import { useWallet } from "@/components/wallet/WalletProvider";
import { joinCoop } from "@/lib/contract";
import { Button } from "@/components/ui/button";

interface JoinCoopButtonProps {
  coopId: number;
  onJoined: () => void;
  isMember?: boolean;
}

export function JoinCoopButton({ coopId, onJoined, isMember = false }: JoinCoopButtonProps) {
  const { address, connected, connect } = useWallet();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);

  if (isMember || joined) {
    return <span className="label-caps text-primary">✓ Member</span>;
  }

  if (!connected) {
    return (
      <Button variant="outline" onClick={connect}>
        Connect to join
      </Button>
    );
  }

  async function handleJoin() {
    if (!address) return;
    setJoining(true);
    setError(null);
    try {
      await joinCoop(address, coopId);
      setJoined(true);
      onJoined();
    } catch (e: unknown) {
      const msg = e instanceof Error ? e.message : "Failed";
      if (msg.includes("AlreadyMember")) {
        setJoined(true);
      } else {
        setError(msg);
      }
    } finally {
      setJoining(false);
    }
  }

  return (
    <div className="flex items-center gap-3">
      <Button onClick={handleJoin} disabled={joining}>
        {joining ? "Joining…" : "Join Cooperative"}
      </Button>
      {error && <span className="text-destructive text-xs">{error}</span>}
    </div>
  );
}
